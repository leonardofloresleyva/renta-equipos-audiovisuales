const fs = require('node:fs');
const path = require('node:path');

const stylesPath = path.join(
  __dirname,
  '..',
  'android',
  'app',
  'src',
  'main',
  'res',
  'values',
  'styles.xml',
);
const styles = fs.readFileSync(stylesPath, 'utf8');
const launchStylePattern = /<style name="AppTheme\.NoActionBarLaunch"[^>]*>[\s\S]*?<\/style>/;
const launchStyleMatch = styles.match(launchStylePattern);

if (!launchStyleMatch) {
  throw new Error(`Launch theme not found in ${stylesPath}`);
}

let launchStyle = launchStyleMatch[0];
const themeItems = {
  windowSplashScreenBackground: '#111827',
  windowSplashScreenAnimatedIcon: '@mipmap/ic_launcher_foreground',
  postSplashScreenTheme: '@style/AppTheme.NoActionBar',
};

for (const [name, value] of Object.entries(themeItems)) {
  const itemPattern = new RegExp(`(<item\\s+name="${name}">)[\\s\\S]*?(</item>)`);
  const item = `<item name="${name}">${value}</item>`;

  if (itemPattern.test(launchStyle)) {
    launchStyle = launchStyle.replace(itemPattern, `$1${value}$2`);
  } else {
    launchStyle = launchStyle.replace(/\s*<\/style>$/, `\n        ${item}\n    </style>`);
  }
}

fs.writeFileSync(stylesPath, styles.replace(launchStylePattern, launchStyle));
