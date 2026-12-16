"""Run a reproducible small WeatherNext 2 Mini ensemble on CPU."""
import argparse
import hashlib
import json
import subprocess
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import torch
from transformers import WeatherNext2FeatureExtractor, WeatherNext2ForWeatherForecasting

REPO = 'https://huggingface.co/weathernext-community/weathernext2-mini'
REV = 'd6dc14db73874d36285b9cfd34c4e1fd8723605c'
FILES = {
    'attention_mask.safetensors':'199e8cf14d174cc646089efcb0c92df1f9dbef5f7a5947a2a965f6ea4482a70f',
    'config.json':'a785c3edcbe23e71b026d2f48e6ea49b361dd577841b0697484a33d982a827d8',
    'generation_config.json':'1ca6d396d3b1f69de45a59cc3b9d90a59ef0e8e72cc7e05cee1eaedecfddedfa',
    'model.safetensors':'b409c80bf643dd363d67c58795fb6bbc1c95a846ee2519da7dbf724b3f6fbd0f',
    'preprocessor_config.json':'ffba14382700c46dea5991497903e8340b3078962bf7fd87c9a4da0649466a50',
}


def checkpoint(folder, download=False):
    folder.mkdir(exist_ok=True, parents=True)
    for name, digest in FILES.items():
        path = folder / name
        if not path.exists() and download:
            subprocess.run(['curl', '--fail', '--location', '--silent', '--show-error',
                            '--retry', '2', '--max-time', '180',
                            f'{REPO}/resolve/{REV}/{name}', '-o', str(path)], check=True)
        if not path.exists() or hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            raise ValueError(f'Check {path}. Use --download for missing files.')


def write_result(file, stamp, totals, seed):
    members = np.asarray(totals)
    hourly = np.repeat(members.mean(axis=0) / 6, 6)
    data = {
        'schema': 'savannah-weather/v1',
        'model': 'WeatherNext 2 Mini',
        'initUtc': datetime.fromtimestamp(stamp, tz=timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'rainMm': hourly.round(6).tolist(),
        'members': len(members),
        'statistic': 'ensemble mean' if len(members) > 1 else 'single member',
        'sourceStepHours': 6,
        'gridDegrees': 1,
        'gridPoint': {'lat': 32.0, 'lon': -81.0},
        'memberRain6hMm': members.round(6).tolist(),
        'memberTotalsMm': members.sum(axis=1).round(6).tolist(),
        'memberSeeds': list(range(seed, seed + len(members))),
        'source': f'{REPO}/tree/{REV}',
        'attribution': 'Google DeepMind WeatherNext Cyclones Mini, converted by the WeatherNext community (CC BY 4.0). Contains modified Copernicus Climate Change Service information 2024 (ERA5 via Google ARCO, regridded to 1 degree). Neither the European Commission nor ECMWF is responsible for any use that may be made of the Copernicus information or data it contains.',
        'limitations': 'Experimental hindcast from ERA5 reanalysis instead of operational HRES. Six-hour totals divided evenly over six hours. The grid is regional. No observed inundation, surge, tide, or evacuation information.',
    }
    temp = file.with_suffix('.part')
    temp.write_text(json.dumps(data, indent=2, allow_nan=False, ensure_ascii=False) + '\n')
    temp.replace(file)


def run(args):
    torch.set_num_threads(args.threads)
    checkpoint(args.weights, args.download)
    processor = WeatherNext2FeatureExtractor.from_pretrained(str(args.weights), local_files_only=True)
    model = WeatherNext2ForWeatherForecasting.from_pretrained(str(args.weights), local_files_only=True).eval()
    with np.load(args.input, allow_pickle=False) as fields:
        stamp = int(fields['init'])
        state = {k: fields[k] for k in processor.input_variables if k not in processor.forcing_variables}
    if processor.time_step_hours != 6 or processor.num_input_timesteps != 2:
        raise ValueError('Expected two conditioning frames six hours apart')
    state.update(processor.compute_forcings(np.array([[stamp - 21600, stamp]])))
    totals = []
    for seed in range(args.seed, args.seed + args.members):
        out = model.generate(
            state=state, feature_extractor=processor,
            seconds_since_epoch=np.array([stamp + 21600], dtype=np.int64),
            num_steps=4, num_members=1, batch_size=1,
            generator=torch.Generator().manual_seed(seed))
        # Latitude -90..90, longitude 0..359. Nearest point to central Savannah.
        rain = np.array([float(frame['total_precipitation_6hr'][0, 122, 279]) * 1000.
                         for frame in out.forecasts])
        if not np.all(np.isfinite(rain)):
            raise ValueError('Missing model output')
        totals.append(np.maximum(rain, 0))
        print(f'Seed {seed} · six-hour millimeters {rain.round(3)}', flush=True)
        del out
    write_result(args.out, stamp, totals, args.seed)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input', type=Path, default=Path('.data/initial.npz'))
    parser.add_argument('--weights', type=Path, default=Path('.data/mini'))
    parser.add_argument('--download', action='store_true', help='Fetch missing files, about 320 MB.')
    parser.add_argument('--out', type=Path, default=Path('replay.json'))
    parser.add_argument('--members', type=int, default=4)
    parser.add_argument('--seed', type=int, default=7)
    parser.add_argument('--threads', type=int, default=5)
    args = parser.parse_args()
    if args.members < 1 or args.threads < 1:
        parser.error('Members and thread count must be positive.')
    run(args)
