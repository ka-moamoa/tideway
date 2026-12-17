# Explore the same storm with two plans

## Try the pump comparison

With an empty plan, choose **Compare → Try Chatham Square**. In the Pin Point study area, the equivalent shortcut is **Try Pin Point**. The Pin Point teaching example near Bond Avenue was selected to make a local change visible. In the exercise, 8 of the 42 footprints within 145 m reach the exposure threshold at hour 17. A powered pump brings that count to zero at that hour. Other hours and nearby streets can still flood. The example provides no basis for siting or sizing a pump.

The Savannah example loads a coastal storm with one powered pump and sets the clock to hour 17. For a plan you built, choose **Compare on map** from the build panel or **Compare** next to Flyover.

1. **Drag the white line.** The left side shows the baseline. The right side shows every project in the plan. The camera, weather, and clock stay synchronized. Double-click the line to center it. Use the arrow keys when the handle has focus.
2. **Play or scrub.** Drag the storm chart to hour 10, press Play, then start Flyover. The camera circles the selected project before taking you to the riverfront. Exposure updates at each completed hour. Pause to discuss what changed and what stayed flooded.
3. **Check the numbers.** In Simulation, orange roofs mark exposed buildings and lime roofs mark buildings that fall below the exposure threshold with your plan. The example counts buildings within 145 m of the pump. At hour 17, the count goes from **16 to 4**. Switch off pump power in the storm settings and run again. Both sides show **16**.
4. **Look beyond the circle.** Select the comparison totals and choose **Whole map** or a different project. A project area selects building centers for counting. The simulation still moves water across its boundary and applies all projects. Click a block for both ground depths.
5. **Change views.** Impacts shows each building’s maximum over the full storm. Access compares the number of cut road links across the map at the selected hour. A link below the cutoff can still be isolated. Use **Exit compare** or press C to return to your plan.

An exposure means the model reaches 15 cm (about 6 in) of water at the building center after accounting for raised entries. These are workshop estimates. They cannot predict damage, occupants affected, or safe routes. The Chatham Square pump is a hypothetical game project.

## Find a familiar block

Choose **Search Savannah** or press **/**. Try **123 W Gordon St**, **Chatham Square**, **Yamacraw Village**, or **City Hall**. Search handles common street abbreviations, directions and a trailing Savannah, Georgia ZIP code. Select a result or use the up and down arrows and press Enter. The magnifying glass opens the same search on smaller screens.

The Savannah index covers downtown and part of Hutchinson Island. It contains 8,589 approximate addresses from the [2025 SAGIS and Chatham County Board of Assessors parcel digest](https://pub.sagis.org/arcgis/rest/services/OpenData/Parcels/FeatureServer/27). Pins represent parcel centers. Entrances, units and some addresses can differ or be missing. Search a nearby street or square if a location is missing. Search text stays on the device.

Browse 25 Savannah neighborhood and area views, 40 landmarks including The Harambee House, 22 squares and 12 parks. A neighborhood view centers the camera on the portion within the map. It does not select an official boundary for flood counts. [Savannah neighborhood data](https://pub.sagis.org/arcgis/rest/services/OpenData/Community/MapServer/10) comes from the City of Savannah and SAGIS.

Save your project before changing maps. Choose **Switch to Pin Point** in Search or Community. The separate Pin Point map has 961 address labels and ten viewpoints. Try **Pin Point Heritage Museum**, **Sweetfield of Eden Baptist Church** or **Diamond Causeway**. An empty result may mean the location is on the other map.

## See streets up close

Zoom in on [East Oglethorpe Avenue](https://ka-moamoa.github.io/tideway/play/#savannah/streets) or [Diamond Causeway](https://ka-moamoa.github.io/tideway/play/#pin-point/streets). Both links open a new view at hour zero. Watch the streets as the storm builds. Switch to **Access** to check which links the model marks as closed.

Street widths, curb lines and crossings are illustrations drawn along mapped roads. The little passing cars are scenery. They avoid modeled closures and fade away in wide views. Their presence or absence cannot tell you whether a road is safe or how much traffic it carries. They have no effect on evacuation timing or scores. When you follow an evacuation, the highlighted vehicles show the modeled trips.

## Choose a graphics setting

Open **Graphics and effects** with the landscape icon above the compass. It shows the active setting, render resolution and approximate frame rate. Turn off **Street traffic** here for a quieter map. The game also respects your device’s reduced motion setting. Try the same scene with each setting before a public workshop.

| Setting | What changes | When to use it |
|---|---|---|
| Automatic | Starts lighter on phone-sized screens. Reduces resolution or effects after sustained slow frames. | Default for mixed hardware and workshops. |
| Detailed | Adds moving clouds, river reflections, ripples, glints, masonry, windows, roof seams and foliage texture. | Good for a large screen or recording. Expect more GPU work and battery use, especially with two views. |
| Lightweight | Limits pixel density and skips the reflection pass and fine surface effects. | Useful on a slower device or when navigation feels uneven. Distant edges and small details can look softer. |

The camera and weather inputs stay shared. Only the selected side of the city is drawn in each part of the screen, though the graphics processor still handles the scene geometry twice. Graphic detail cannot increase the accuracy of the 20 m flood grid. The artistic rain, reflected light and sky are visual cues only.
