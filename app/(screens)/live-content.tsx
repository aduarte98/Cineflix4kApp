import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Alert,
  FlatList,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { WebView } from 'react-native-webview';
import { Video, ResizeMode } from 'expo-av';
import channelsJson from '../../Channel.json';
// @ts-ignore
import { CastButton, showCastPicker } from 'react-native-google-cast';

// DLNA via SSDP + SOAP
import { Client as SSDPClient } from 'node-ssdp';

// WebOS via ConnectSDK
import { NativeModules } from 'react-native';
const { ConnectSDKModule } = NativeModules;

const { width } = Dimensions.get('window');

interface ChannelServer {
  name: string;
  url: string;
  quality: string;
}

interface DLNADevice {
  name: string;
  location: string;
}

interface WebOSDevice {
  id: string;
  name: string;
}

const LiveContentScreen: React.FC = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const webviewRef = useRef<WebView>(null);

  const channelName = (params.channel as string) || '';

  const [selectedServer, setSelectedServer] = useState(0);
  const [channelServers, setChannelServers] = useState<ChannelServer[]>([]);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [useNativePlayer, setUseNativePlayer] = useState(false);

  // DLNA
  const [dlnaModalVisible, setDlnaModalVisible] = useState(false);
  const [dlnaDevices, setDlnaDevices] = useState<DLNADevice[]>([]);

  // WebOS
  const [webosModalVisible, setWebosModalVisible] = useState(false);
  const [webosDevices, setWebosDevices] = useState<WebOSDevice[]>([]);

  // Intercepta fetch/XHR para capturar links de vídeo
  const injectedJS = `
    (function() {
      function interceptFetch() {
        const originalFetch = window.fetch;
        window.fetch = function() {
          const url = arguments[0];
          if (typeof url === 'string' && (url.includes('.m3u8') || url.includes('.mp4'))) {
            window.ReactNativeWebView.postMessage(url);
          }
          return originalFetch.apply(this, arguments);
        };
      }

      function interceptXHR() {
        const open = XMLHttpRequest.prototype.open;
        XMLHttpRequest.prototype.open = function(method, url) {
          if (typeof url === 'string' && (url.includes('.m3u8') || url.includes('.mp4'))) {
            window.ReactNativeWebView.postMessage(url);
          }
          return open.apply(this, arguments);
        };
      }

      interceptFetch();
      interceptXHR();
      true;
    })();
  `;

  useEffect(() => {
    const channelData = (channelsJson as any[]).find(c => c.nome === channelName);
    if (channelData) {
      const links = ['link','link2','link3','link4','link5']
        .filter(k => channelData[k])
        .map((key, index) => ({
          name: `Servidor ${index + 1}`,
          url: channelData[key],
          quality: ['HD','HD','FHD','FHD','4K'][index] || 'HD',
        }));
      setChannelServers(links);
    }
  }, [channelName]);

  // Parar player ao sair da tela
  useEffect(() => {
    return () => setUseNativePlayer(false);
  }, []);

  // DLNA
  const castToDLNA = async () => {
    if (!videoUrl) return Alert.alert('Aviso', 'Nenhum vídeo detectado.');
    try {
      const client = new SSDPClient();
      const devices: DLNADevice[] = [];

      client.on('response', (headers: any) => {
        devices.push({
          name: headers.SERVER || 'Dispositivo DLNA',
          location: headers.LOCATION,
        });
        setDlnaDevices([...devices]);
      });

      client.search('urn:schemas-upnp-org:device:MediaRenderer:1');
      setDlnaModalVisible(true);
    } catch (err) {
      console.log('❌ Erro DLNA:', err);
      Alert.alert('DLNA', 'Não foi possível encontrar dispositivos.');
    }
  };

  const sendDLNA = async (device: DLNADevice) => {
    if (!videoUrl) return;
    const soapBody = `
      <s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/"
                  s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">
        <s:Body>
          <u:SetAVTransportURI xmlns:u="urn:schemas-upnp-org:service:AVTransport:1">
            <InstanceID>0</InstanceID>
            <CurrentURI>${videoUrl}</CurrentURI>
            <CurrentURIMetaData></CurrentURIMetaData>
          </u:SetAVTransportURI>
        </s:Body>
      </s:Envelope>
    `;
    try {
      await fetch(`${device.location}/upnp/control/AVTransport1`, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/xml; charset="utf-8"',
          'SOAPACTION': '"urn:schemas-upnp-org:service:AVTransport:1#SetAVTransportURI"',
        },
        body: soapBody,
      });
      Alert.alert('Sucesso', `Enviado para ${device.name}`);
      setDlnaModalVisible(false);
    } catch {
      Alert.alert('Erro DLNA', 'Não foi possível transmitir para a TV.');
    }
  };

  // WebOS
  const castToWebOS = async () => {
    if (!videoUrl) return Alert.alert('Aviso', 'Nenhum vídeo detectado.');
    if (!ConnectSDKModule) return Alert.alert('WebOS', 'ConnectSDK não disponível.');

    try {
      const devices: string[] = await ConnectSDKModule.discoverDevices();
      const formatted = devices.map((name, idx) => ({ id: String(idx), name }));
      setWebosDevices(formatted);
      setWebosModalVisible(true);
    } catch (err) {
      console.log('❌ Erro WebOS:', err);
      Alert.alert('WebOS', 'Não foi possível encontrar TVs LG.');
    }
  };

  const sendWebOS = async (device: WebOSDevice) => {
    try {
      if (!videoUrl) return;
      await ConnectSDKModule.playVideo(videoUrl);
      Alert.alert('Sucesso', `Enviado para ${device.name}`);
      setWebosModalVisible(false);
    } catch {
      Alert.alert('Erro WebOS', 'Não foi possível transmitir para a TV LG.');
    }
  };

  const castToChromecast = () => {
    if (!videoUrl) return;
    showCastPicker();
  };

  const handleServerChange = (index: number) => {
    setSelectedServer(index);
    setVideoUrl(null);
    setUseNativePlayer(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={()=>router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff"/>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{channelName}</Text>
        <TouchableOpacity onPress={()=>{}} style={styles.epgButton}>
          <Ionicons name="list" size={24} color="#fff"/>
        </TouchableOpacity>
      </View>

      {/* Player */}
      <View style={styles.playerContainer}>
        {useNativePlayer && videoUrl ? (
        <Video
          source={{ uri: videoUrl || '' }}
          style={styles.nativePlayer}
          useNativeControls
          resizeMode={ResizeMode.CONTAIN}
        />
      ) : channelServers[selectedServer]?.url ? (
        <WebView
          ref={webviewRef}
          source={{ uri: channelServers[selectedServer].url || '' }}
          style={styles.webview}
          allowsFullscreenVideo
          mediaPlaybackRequiresUserAction={false}
          javaScriptEnabled
          domStorageEnabled
          injectedJavaScript={injectedJS}
          onMessage={event => {
            const url = event.nativeEvent.data;
            if (url && typeof url === 'string' && url !== videoUrl) {
              setVideoUrl(url);
              Alert.alert('🎯 Vídeo detectado', url);
            }
          }}
          originWhitelist={['*']}
        />
      ) : (
        <Text style={{ color:'#fff', textAlign:'center', marginTop:20 }}>
          Carregando servidor...
        </Text>
      )}
      </View>

      {/* Controles */}
      <View style={styles.controlsContainer}>
        <TouchableOpacity style={styles.controlButton} onPress={()=>setUseNativePlayer(true)}>
          <Ionicons name="play-circle-outline" size={24} color="#fff"/>
        </TouchableOpacity>
        <TouchableOpacity style={styles.controlButton} onPress={castToDLNA}>
          <Ionicons name="tv-outline" size={24} color="#fff"/>
        </TouchableOpacity>
        <TouchableOpacity style={styles.controlButton} onPress={castToWebOS}>
          <Ionicons name="logo-web-component" size={24} color="#fff"/>
        </TouchableOpacity>
        {videoUrl?.includes('.m3u8') && (
          <CastButton style={{ tintColor: '#fff', height: 40, width: 40, marginLeft: 8 }}/>
        )}
      </View>

      {/* Modais DLNA */}
      <Modal visible={dlnaModalVisible} transparent animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Escolha a TV DLNA</Text>
            <FlatList
              data={dlnaDevices}
              keyExtractor={(item,index)=>`${item.location}-${index}`}
              renderItem={({item})=>(
                <TouchableOpacity style={styles.modalItem} onPress={()=>sendDLNA(item)}>
                  <Text style={styles.modalItemText}>{item.name}</Text>
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity style={styles.modalCancel} onPress={()=>setDlnaModalVisible(false)}>
              <Text style={styles.modalCancelText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modais WebOS */}
      <Modal visible={webosModalVisible} transparent animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Escolha a TV LG WebOS</Text>
            <FlatList
              data={webosDevices}
              keyExtractor={(item)=>item.id}
              renderItem={({item})=>(
                <TouchableOpacity style={styles.modalItem} onPress={()=>sendWebOS(item)}>
                  <Text style={styles.modalItemText}>{item.name}</Text>
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity style={styles.modalCancel} onPress={()=>setWebosModalVisible(false)}>
              <Text style={styles.modalCancelText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container:{flex:1,backgroundColor:'#000'},
  header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingHorizontal:16,paddingVertical:12,backgroundColor:'rgba(0,0,0,0.8)'},
  backButton:{padding:8},
  headerTitle:{color:'#fff',fontSize:18,fontWeight:'bold',flex:1,textAlign:'center'},
  epgButton:{padding:8},
  playerContainer:{flex:1,backgroundColor:'#000'},
  webview:{flex:1},
  nativePlayer:{flex:1,backgroundColor:'#000'},
  controlsContainer:{flexDirection:'row',justifyContent:'space-around',paddingVertical:16,backgroundColor:'rgba(0,0,0,0.8)'},
  controlButton:{padding:12,backgroundColor:'rgba(255,255,255,0.1)',borderRadius:20},
  modalContainer:{flex:1,justifyContent:'center',alignItems:'center',backgroundColor:'rgba(0,0,0,0.5)'},
  modalContent:{width:'80%',backgroundColor:'#111',borderRadius:8,padding:16},
  modalTitle:{color:'#fff',fontSize:16,fontWeight:'bold',marginBottom:12},
  modalItem:{padding:12,borderBottomWidth:1,borderBottomColor:'#222'},
  modalItemText:{color:'#fff',fontSize:14},
  modalCancel:{marginTop:12,padding:12,backgroundColor:'#333',borderRadius:6,alignItems:'center'},
  modalCancelText:{color:'#fff',fontSize:14,fontWeight:'bold'},
});

export default LiveContentScreen;
