package com.anonymous.frontend;

import android.app.Application;
import com.facebook.react.ReactApplication;
import com.facebook.react.ReactNativeHost;
import com.facebook.react.ReactPackage;
import com.facebook.react.PackageList;
import com.facebook.react.ReactInstanceManager;
import com.facebook.react.bridge.NativeModule;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.uimanager.ViewManager;

import com.seuprojeto.connectsdk.ConnectSdkModule; // seu import

import java.util.Arrays;
import java.util.Collections;
import java.util.List;

public class MainApplication extends Application implements ReactApplication {

    private final ReactNativeHost mReactNativeHost = new ReactNativeHost(this) {
        @Override
        public boolean getUseDeveloperSupport() {
            return BuildConfig.DEBUG;
        }

        @Override
        protected List<ReactPackage> getPackages() {
            @SuppressWarnings("UnnecessaryLocalVariable")
            List<ReactPackage> packages = new PackageList(this).getPackages();
            // Adicionando manualmente seu módulo ConnectSDK
            packages.add(new ReactPackage() {
                @Override
                public List<NativeModule> createNativeModules(ReactApplicationContext reactContext) {
                    return Arrays.<NativeModule>asList(new ConnectSdkModule(reactContext));
                }

                @Override
                public List<ViewManager> createViewManagers(ReactApplicationContext reactContext) {
                    return Collections.emptyList();
                }
            });
            return packages;
        }

        @Override
        protected String getJSMainModuleName() {
            return "index";
        }
    };

    @Override
    public ReactNativeHost getReactNativeHost() {
        return mReactNativeHost;
    }
}
