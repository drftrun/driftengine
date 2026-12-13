# What R8 cannot see a call to.
#
# The page reaches the host by name: `addJavascriptInterface` hands it an object, and JavaScript then calls
# a method by what it is called. Renamed, every one of them would be `undefined` on a phone and fine in
# every build made without shrinking. Android's own rules keep annotated methods and not the class they are
# in, so both are named.
-keepattributes RuntimeVisibleAnnotations,AnnotationDefault
-keep class dev.driftengine.host.HostBridge {
    @android.webkit.JavascriptInterface <methods>;
}

# Named in the manifest, which the plugin reads for itself; said here so that a stack trace from a player's
# phone names the activity it came from.
-keep class dev.driftengine.host.MainActivity { *; }

# Line numbers in what a player sends back, with the file's own name left out of them.
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
