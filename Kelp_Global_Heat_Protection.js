
/*
==========================================
KELP IN HOT WATER
A Global Comparison of Kelp Habitat,
Marine Protection and Ocean Heat Stress

Jake Davis | MB5370 Marine Genomics
Google Earth Engine

Study period: June 2023 – May 2024
Regions: California, Tasmania, Southern Chile
==========================================
*/


// ========================================
// 1. STUDY REGIONS
// ========================================

var regions = ee.FeatureCollection([
  ee.Feature(
    ee.Geometry.Rectangle([-125, 32, -117, 42]),
    {name: 'California'}
  ),
  ee.Feature(
    ee.Geometry.Rectangle([144, -44, 149, -39]),
    {name: 'Tasmania'}
  ),
  ee.Feature(
    ee.Geometry.Rectangle([-76, -47, -72, -39]),
    {name: 'Southern Chile'}
  )
]);


// ========================================
// 2. SEA SURFACE TEMPERATURE
// ========================================

// NOAA OISST daily temperature anomalies
var oisst = ee.ImageCollection(
  'NOAA/CDR/OISST/V2_1'
)
.filterDate('2023-06-01', '2024-06-01')
.select('anom');

// Convert anomaly scale to degrees Celsius
var meanAnomaly = oisst.mean()
  .multiply(0.01)
  .rename('SST_anomaly_C')
  .clipToCollection(regions);

// Mean anomaly within each study rectangle
var regionalSST = meanAnomaly.reduceRegions({
  collection: regions,
  reducer: ee.Reducer.mean(),
  scale: 27830,
  tileScale: 4
});

print(
  'Regional SST anomalies (°C):',
  regionalSST.select(['name', 'mean'])
);


// ========================================
// 3. APPROXIMATE COASTAL SST
// ========================================

// Exploratory coastal mask based on the
// coarse-resolution NOAA ocean grid.

var oceanMask = oisst.first()
  .select('anom')
  .mask();

var nearCoast = oceanMask.unmask(0)
  .focal_min({
    radius: 30000,
    units: 'meters'
  })
  .eq(0)
  .and(oceanMask);

var coastalAnomaly = meanAnomaly
  .updateMask(nearCoast);

// Recalculate approximate coastal averages
var coastalSST = coastalAnomaly.reduceRegions({
  collection: regions,
  reducer: ee.Reducer.mean(),
  scale: 27830,
  tileScale: 4
});

print(
  'Approximate coastal SST anomalies (°C):',
  coastalSST.select(['name', 'mean'])
);


// ========================================
// 4. MARINE PROTECTED AREAS
// ========================================

var allProtectedAreas = ee.FeatureCollection(
  'WCMC/WDPA/current/polygons'
);

// Include Marine and Coastal classifications
var mpa = allProtectedAreas
  .filterBounds(regions.geometry())
  .filter(
    ee.Filter.inList(
      'REALM',
      ['Marine', 'Coastal']
    )
  );

// Raster display layers clipped to study sites
var mpaFill = ee.Image().byte().paint({
  featureCollection: mpa,
  color: 1
}).clipToCollection(regions);

var mpaOutline = ee.Image().byte().paint({
  featureCollection: mpa,
  color: 1,
  width: 2
}).clipToCollection(regions);


// ========================================
// 5. MODELLED KELP DISTRIBUTION
// ========================================

// Uploaded global kelp biome dataset
var kelp = ee.FeatureCollection(
  'projects/mb5370-global-analysis/assets/global_kelp_distribution'
);

// Select features intersecting study regions
var studyKelp = kelp.filterBounds(
  regions.geometry()
);

// Semi-transparent kelp fill
var kelpFill = ee.Image().byte().paint({
  featureCollection: studyKelp,
  color: 1
}).clipToCollection(regions);

// Bright kelp outlines
var kelpOutline = ee.Image().byte().paint({
  featureCollection: studyKelp,
  color: 1,
  width: 2
}).clipToCollection(regions);


// ========================================
// 6. DARK OCEAN BASEMAP
// ========================================

var darkStyle = [
  {
    elementType: 'geometry',
    stylers: [{color: '#17232c'}]
  },
  {
    elementType: 'labels.text.fill',
    stylers: [{color: '#a9c0bf'}]
  },
  {
    elementType: 'labels.text.stroke',
    stylers: [{color: '#101b24'}]
  },
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{color: '#081520'}]
  },
  {
    featureType: 'road',
    stylers: [{visibility: 'off'}]
  },
  {
    featureType: 'poi',
    stylers: [{visibility: 'off'}]
  },
  {
    featureType: 'administrative',
    elementType: 'geometry.stroke',
    stylers: [{color: '#42515a'}]
  }
];

Map.setOptions('Midnight', {
  Midnight: darkStyle
}, ['Midnight', 'SATELLITE']);


// ========================================
// 7. MAP LAYERS
// Bottom to top — correct stacking order
// ========================================

// Remove existing display layers
Map.layers().reset([]);

// Temperature palette
var heatPalette = [
  '275779',
  '477d95',
  '142c39',
  'd2a64f',
  'ed873c',
  'd84d34',
  'a92930'
];

// LAYER 1: SST anomalies (bottom)

 // ========================================
 // SMOOTHER COASTAL SST VISUALIZATION
 // ========================================

 // Higher-resolution coastline from NOAA ETOPO1
 var bathymetry = ee.Image('NOAA/NGDC/ETOPO1')
   .select('bedrock');

 // Only display temperatures over the ocean
 // Interpolate bathymetry before creating the coastline mask
var oceanCoastMask = bathymetry
  .resample('bilinear')
  .lt(0);

 // Smooth visual interpolation and coastal masking
 var displayAnomaly = meanAnomaly
   .resample('bilinear')
   .updateMask(oceanCoastMask);

 // SST layer — initially hidden
 Map.addLayer(
   displayAnomaly,
   {
     min: -2,
     max: 2,
     palette: heatPalette
   },
   'SST anomalies | Smooth coastal display',
   false
 );


// LAYER 2: MPA transparent fill
Map.addLayer(
  mpaFill,
  {palette: ['f5d66b']},
  'Protected areas - fill',
  true,
  0.12
);

// LAYER 3: Kelp transparent fill
Map.addLayer(
  kelpFill,
  {palette: ['2e8b57']},
  'Kelp habitat - fill',
  true,
  0.35
);

// LAYER 4: Kelp outlines
Map.addLayer(
  kelpOutline,
  {palette: ['4edb82']},
  'Kelp habitat - outlines',
  true
);

// LAYER 5: MPA outlines (top)
Map.addLayer(
  mpaOutline,
  {palette: ['f5d66b']},
  'Protected areas - outlines',
  true
);


// ========================================
// 8. NAVIGATION PANEL
// ========================================

var navigation = ui.Panel({
  style: {
    position: 'top-left',
    width: '225px',
    padding: '12px',
    backgroundColor: '#11232c'
  }
});

navigation.add(ui.Label(
  'KELP IN HOT WATER',
  {
    color: '#ecf7f0',
    backgroundColor: '#11232c',
    fontSize: '16px',
    fontWeight: 'bold',
    margin: '0 0 8px 0'
  }
));

navigation.add(ui.Label(
  'SELECT A STUDY REGION',
  {
    color: '#a0c4b5',
    backgroundColor: '#11232c',
    fontSize: '11px',
    margin: '0 0 8px 0'
  }
));

// Compact navigation buttons
function addRegionButton(label, lon, lat, zoom) {

  var button = ui.Button({
    label: label,
    onClick: function() {
      Map.setCenter(lon, lat, zoom);
    },
    style: {
      width: '185px',
      color: '#173f35',
      backgroundColor: '#e2eee6',
      fontSize: '12px',
      fontWeight: 'bold',
      margin: '3px 0',
      padding: '2px'
    }
  });

  navigation.add(button);
}

addRegionButton('California', -121, 37, 6);
addRegionButton('Tasmania', 146.5, -42, 7);
addRegionButton('Southern Chile', -74, -43, 7);
addRegionButton('Global overview', -105, 0, 2);

Map.add(navigation);


// ========================================
// 9. DARK LEGEND AND RESULTS PANEL
// ========================================

var legend = ui.Panel({
  style: {
    position: 'bottom-right',
    width: '250px',
    padding: '12px',
    backgroundColor: '#11232c'
  }
});

// Dark label helper
function legendText(text, color, size, bold) {
  return ui.Label({
    value: text,
    style: {
      color: color,
      backgroundColor: '#11232c',
      fontSize: size,
      fontWeight: bold ? 'bold' : 'normal',
      margin: '4px 0',
      padding: '0'
    }
  });
}

// Legend title
legend.add(legendText(
  'MAP LEGEND',
  '#e8f4ef',
  '15px',
  true
));

// Legend item helper
function addLegendItem(color, label) {

  var swatch = ui.Label('', {
    backgroundColor: color,
    padding: '6px',
    margin: '3px 8px 3px 0'
  });

  var labelWidget = legendText(
    label,
    '#dbeae3',
    '11px',
    false
  );

  legend.add(ui.Panel({
    widgets: [swatch, labelWidget],
    layout: ui.Panel.Layout.flow('horizontal'),
    style: {
      backgroundColor: '#11232c',
      margin: '2px 0'
    }
  }));
}

// Layer legend
addLegendItem(
  '#4edb82',
  'Modelled kelp habitat'
);

addLegendItem(
  '#f5d66b',
  'Marine / coastal protected areas'
);

// SST scale
legend.add(legendText(
  'SST ANOMALY (°C)',
  '#a0c4b5',
  '11px',
  true
));

var heatColors = [
  '#275779',
  '#477d95',
  '#142c39',
  '#d2a64f',
  '#ed873c',
  '#d84d34',
  '#a92930'
];

var colorBar = ui.Panel({
  layout: ui.Panel.Layout.flow('horizontal'),
  style: {
    backgroundColor: '#11232c'
  }
});

heatColors.forEach(function(color) {
  colorBar.add(ui.Label('', {
    backgroundColor: color,
    padding: '6px 12px',
    margin: '0'
  }));
});

legend.add(colorBar);

legend.add(legendText(
  '-2°C          0°C          +2°C',
  '#dbeae3',
  '11px',
  false
));

// Regional anomaly results
legend.add(legendText(
  'MEAN COASTAL SST ANOMALY',
  '#a0c4b5',
  '11px',
  true
));

// Values from previously checked GEE results,
// rounded for presentation.
legend.add(legendText(
  'California       +0.34°C',
  '#f4ad68',
  '12px',
  true
));

legend.add(legendText(
  'Tasmania         +0.95°C',
  '#f28a45',
  '12px',
  true
));

legend.add(legendText(
  'Southern Chile   -0.73°C',
  '#82b9d4',
  '12px',
  true
));

// Supporting information
legend.add(legendText(
  'June 2023 - May 2024',
  '#93ada8',
  '10px',
  false
));

legend.add(legendText(
  'Modelled habitat and approximate coastal SST exposure.',
  '#93ada8',
  '10px',
  false
));

Map.add(legend);


// ========================================
// 10. INITIAL MAP VIEW
// ========================================

Map.setCenter(-121, 37, 6);

// End of Kelp in Hot Water
