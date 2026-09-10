# -------------------------------------------------------------------------
# TControlPRO - ProGuard/R8 Optimized Security Configuration
# -------------------------------------------------------------------------

# 1. CORE PROTECTION & OBFUSCATION SETTINGS
# -------------------------------------------------------------------------
# Remove debug information but keep enough for basic stack tracking
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# Global obfuscation and optimization
-allowaccessmodification
-repackageclasses ''

# 2. CAPACITOR CORE & PLUGINS PROTECTION
# -------------------------------------------------------------------------
# Required for JS to Native bridge
-keepattributes JavascriptInterface

# Keep all capacitor classes and their annotations
-keep class com.getcapacitor.** { *; }
-keep @interface com.getcapacitor.**

# Protect all Plugin classes from being renamed or stripped
-keep public class * extends com.getcapacitor.Plugin
-keepclassmembers class * extends com.getcapacitor.Plugin {
    @com.getcapacitor.PluginMethod public void *(...);
}

# 3. FIREBASE AUTH & FIRESTORE PROTECTION
# -------------------------------------------------------------------------
# Keep Google Play Services and Firebase internal logic
-keep class com.google.firebase.** { *; }
-keep class com.google.android.gms.** { *; }

# Important for Firestore data mapping (POJOs)
-keepattributes Signature,RuntimeVisibleAnnotations,AnnotationDefault
-keepclassmembers class * {
  @com.google.firebase.firestore.PropertyName <fields>;
  @com.google.firebase.firestore.PropertyName <methods>;
}

# 4. BIOMETRIC AUTH PROTECTION
# -------------------------------------------------------------------------
-keep class androidx.biometric.** { *; }
-keep class com.aparajita.capacitor.biometricauth.** { *; }

# 5. GENERAL ANDROID & WEBVIEW STABILITY
# -------------------------------------------------------------------------
-keepclassmembers class * extends android.webkit.WebViewClient {
    public void *(android.webkit.WebView, java.lang.String, android.graphics.Bitmap);
    public boolean *(android.webkit.WebView, java.lang.String);
}

-dontwarn com.getcapacitor.**
-dontwarn com.google.firebase.**
-dontwarn androidx.biometric.**
-dontwarn com.google.android.gms.**

# -------------------------------------------------------------------------
# SECURITY NOTE:
# JavaScript (.js) files in 'assets/public' are obfuscated during the
# Vite/Web build process. ProGuard/R8 secures the native environment,
# plugins, and the communication bridge to prevent side-loading or
# unauthorized inspection of the native-web interface.
# -------------------------------------------------------------------------
