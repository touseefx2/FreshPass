const { withGradleProperties } = require("@expo/config-plugins");

/**
 * Release build ran out of memory in D8 (mergeExtDexRelease) with the
 * default 2 GB Gradle heap. prebuild --clean rewrites gradle.properties,
 * so keep the bigger heap here.
 */
const JVM_ARGS = "-Xmx4096m -XX:MaxMetaspaceSize=1024m";

module.exports = function withAndroidGradleHeap(config) {
  return withGradleProperties(config, (config) => {
    const props = config.modResults;
    const item = props.find(
      (p) => p.type === "property" && p.key === "org.gradle.jvmargs",
    );
    if (item) item.value = JVM_ARGS;
    else props.push({ type: "property", key: "org.gradle.jvmargs", value: JVM_ARGS });
    return config;
  });
};
