const { withAppBuildGradle } = require('expo/config-plugins');

/** Sets the generated Android APK filename to AROS.apk */
function withArosApkName(config) {
  return withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.contents.includes('// AROS APK name')) {
      return cfg;
    }

    cfg.modResults.contents += `
// AROS APK name
android.applicationVariants.all { variant ->
    variant.outputs.all {
        outputFileName = "AROS.apk"
    }
}
`;
    return cfg;
  });
}

module.exports = withArosApkName;
