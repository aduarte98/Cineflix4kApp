package com.seuprojeto.connectsdk;

import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.Promise;

import com.connectsdk.discovery.DiscoveryManager;
import com.connectsdk.core.ConnectableDevice;
import com.connectsdk.service.capability.MediaPlayer;
import com.connectsdk.service.command.MediaLaunchListener;

import java.util.ArrayList;
import java.util.List;

public class ConnectSdkModule extends ReactContextBaseJavaModule {

    private DiscoveryManager discoveryManager;

    public ConnectSdkModule(ReactApplicationContext reactContext) {
        super(reactContext);
        // Inicializa o DiscoveryManager
        discoveryManager = new DiscoveryManager(reactContext);
        discoveryManager.start();
    }

    @Override
    public String getName() {
        return "ConnectSdk";
    }

    @ReactMethod
    public void discoverDevices(Promise promise) {
        ArrayList<String> deviceNames = new ArrayList<>();
        List<ConnectableDevice> devices = discoveryManager.getCompatibleDevices(); // nova forma
        if (devices != null) {
            for (ConnectableDevice device : devices) {
                deviceNames.add(device.getFriendlyName());
            }
        }
        promise.resolve(deviceNames);
    }

    @ReactMethod
    public void playVideo(String url, Promise promise) {
        List<ConnectableDevice> devices = discoveryManager.getCompatibleDevices();
        if (devices != null && !devices.isEmpty()) {
            for (ConnectableDevice device : devices) {
                MediaPlayer mediaPlayer = device.getMediaPlayer();
                if (mediaPlayer != null) {
                    mediaPlayer.playMedia(url, "video/mp4", new MediaLaunchListener() {
                        @Override
                        public void onSuccess() {
                            promise.resolve("Enviado para " + device.getFriendlyName());
                        }

                        @Override
                        public void onError(ServiceCommandError error) {
                            promise.reject("ERRO", new Exception(error.getMessage()));
                        }
                    });
                }
            }
        } else {
            promise.reject("ERRO", new Exception("Nenhum dispositivo encontrado"));
        }
    }
}
