const svg2img = require('svg2img');
const fs = require('fs');

const svgStr = `
<svg width="256" height="256" viewBox="0 0 256 256" fill="none" xmlns="http://www.w3.org/2000/svg">
  <!-- Dark Background -->
  <rect width="256" height="256" rx="64" fill="#050505"/>
  <!-- Central Node -->
  <circle cx="128" cy="128" r="24" fill="white"/>
  <!-- Outer Nodes -->
  <circle cx="64" cy="128" r="12" fill="white"/>
  <circle cx="192" cy="128" r="12" fill="white"/>
  <circle cx="128" cy="64" r="12" fill="white"/>
  <circle cx="128" cy="192" r="12" fill="white"/>
  <!-- Connecting Lines -->
  <path d="M88 128H104M152 128H168M128 88V104M128 152V168" stroke="white" stroke-width="8" stroke-linecap="round"/>
  <!-- Accent Dots -->
  <circle cx="176" cy="80" r="4" fill="#58A6FF"/>
  <circle cx="80" cy="176" r="4" fill="#58A6FF"/>
</svg>
`;

svg2img(svgStr, { width: 256, height: 256 }, function(error, buffer) {
    if (error) {
        console.error(error);
        process.exit(1);
    }
    fs.writeFileSync('resources/icon.png', buffer);
    console.log('Successfully generated resources/icon.png');
});
