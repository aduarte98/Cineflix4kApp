import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  Image,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';

// Importando seu JSON
import channelsJson from '../Channel.json'; // ajuste o caminho conforme necessário

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 3;

interface Channel {
  id: string;
  name: string;
  logo: string;
  category: string;
  links: string[];
  isLive?: boolean;
  isFavorite?: boolean;
}

const LiveTVScreen: React.FC = () => {
  const router = useRouter();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [categories, setCategories] = useState<string[]>(['Todos']);

  useEffect(() => {
    loadChannels();
  }, []);

  const loadChannels = async () => {
    try {
      setLoading(true);
      await new Promise(resolve => setTimeout(resolve, 500));

      const formattedChannels = channelsJson.map((item, index) => ({
        id: `${index}`,
        name: item.nome,
        logo: 'https://cineflix4k.vercel.app' + item.imagem,
        category: item.categoria || 'Outros',
        links: [item.link, item.link2, item.link3, item.link4, item.link5].filter((l): l is string => typeof l === 'string' && !!l),
        isLive: true,
      }));

      setChannels(formattedChannels);

      const uniqueCategories = Array.from(
        new Set(formattedChannels.map(c => c.category))
      );
      setCategories(['Todos', ...uniqueCategories]);
    } catch (error) {
      console.error('Erro ao carregar canais:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadChannels();
    setRefreshing(false);
  };

  const handleChannelPress = (channel: Channel) => {
    const channelUrl = channel.links[0]; // pega o primeiro link disponível
    router.push({
      pathname: '/live-content',
      params: { channel: channel.name, url: channelUrl },
    });
  };

  const toggleFavorite = (channelId: string) => {
    setChannels(prevChannels =>
      prevChannels.map(channel =>
        channel.id === channelId
          ? { ...channel, isFavorite: !channel.isFavorite }
          : channel
      )
    );
  };

  const filteredChannels =
    selectedCategory === 'Todos'
      ? channels
      : channels.filter(channel => channel.category === selectedCategory);

  const renderCategoryButton = (category: string) => (
    <TouchableOpacity
      key={category}
      style={[
        styles.categoryButton,
        selectedCategory === category && styles.selectedCategory
      ]}
      onPress={() => setSelectedCategory(category)}
    >
      <Text
        style={[
          styles.categoryText,
          selectedCategory === category && styles.selectedCategoryText
        ]}
      >
        {category}
      </Text>
    </TouchableOpacity>
  );

  const renderChannelCard = ({ item }: { item: Channel }) => (
    <TouchableOpacity
      style={styles.channelCard}
      onPress={() => handleChannelPress(item)}
      activeOpacity={0.8}
    >
      <View style={styles.imageContainer}>
        <Image source={{ uri: item.logo }} style={styles.channelLogo} />
        {item.isLive && (
          <View style={styles.liveIndicator}>
            <Text style={styles.liveText}>AO VIVO</Text>
          </View>
        )}
        <TouchableOpacity
          style={styles.favoriteButton}
          onPress={() => toggleFavorite(item.id)}
        >
          <Ionicons
            name={item.isFavorite ? 'heart' : 'heart-outline'}
            size={16}
            color={item.isFavorite ? '#2FA8BF' : '#fff'}
          />
        </TouchableOpacity>
      </View>
      <Text style={styles.channelName} numberOfLines={2}>
        {item.name}
      </Text>
      <Text style={styles.channelCategory}>{item.category}</Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Carregando canais...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <ScrollView
        style={styles.scrollContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#2FA8BF"
            colors={['#2FA8BF']}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Image
            source={require('../assets/images/Logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <TouchableOpacity style={styles.searchButton}>
            <Ionicons name="search" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
        <Text style={styles.pageTitle}>TV Ao Vivo</Text>

        {/* Categories */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoriesContainer}
          contentContainerStyle={styles.categoriesContent}
        >
          {categories.map(renderCategoryButton)}
        </ScrollView>

        {/* Channels Grid */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {selectedCategory === 'Todos' ? 'Todos os Canais' : selectedCategory}
          </Text>
          <FlatList
            data={filteredChannels}
            renderItem={renderChannelCard}
            keyExtractor={item => item.id}
            numColumns={3}
            scrollEnabled={false}
            contentContainerStyle={styles.channelsGrid}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  scrollContainer: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: '#fff', fontSize: 16 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  pageTitle: { fontSize: 24, fontWeight: 'bold', color: '#2FA8BF', marginBottom: 16, paddingHorizontal: 16 },
  logo: { width: 200, height: 80 },
  searchButton: { padding: 8 },
  categoriesContainer: { marginBottom: 16 },
  categoriesContent: { paddingHorizontal: 16 },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: '#333',
  },
  selectedCategory: { backgroundColor: '#2FA8BF' },
  categoryText: { color: '#ccc', fontSize: 14, fontWeight: '600' },
  selectedCategoryText: { color: '#fff' },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff', marginBottom: 12, paddingHorizontal: 16 },
  channelsGrid: { paddingHorizontal: 16 },
  channelCard: { width: CARD_WIDTH, marginBottom: 16, marginHorizontal: 4 },
  imageContainer: {
    position: 'relative',
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 8,
    backgroundColor: '#222',
    height: CARD_WIDTH * 0.7,
    justifyContent: 'center',
    alignItems: 'center',
  },
  channelLogo: { width: '80%', height: '80%', resizeMode: 'contain' },
  liveIndicator: {
    position: 'absolute',
    top: 4,
    left: 4,
    backgroundColor: '#ff0000',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 3,
  },
  liveText: { fontSize: 8, fontWeight: 'bold', color: '#fff' },
  favoriteButton: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 12,
    padding: 4,
  },
  channelName: { fontSize: 12, fontWeight: '600', color: '#fff', marginBottom: 2, textAlign: 'center' },
  channelCategory: { fontSize: 10, color: '#999', textAlign: 'center' },
});

export default LiveTVScreen;
