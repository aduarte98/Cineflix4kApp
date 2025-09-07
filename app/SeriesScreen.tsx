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

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 64) / 2;
const HERO_HEIGHT = 220;

// TMDB API
const API_KEY = 'c5c8e6e09d68c0e14442d88242f42487';
const BASE_URL = 'https://api.themoviedb.org/3';

// Series genres
const GENRES = {
  10759: { name: 'Ação e Aventura', id: 10759 },
  35: { name: 'Comédia', id: 35 },
  80: { name: 'Crime', id: 80 },
  99: { name: 'Documentário', id: 99 },
  18: { name: 'Drama', id: 18 },
  10751: { name: 'Família', id: 10751 },
  10762: { name: 'Infantil', id: 10762 },
  9648: { name: 'Mistério', id: 9648 },
  10765: { name: 'Ficção Científica e Fantasia', id: 10765 },
  10766: { name: 'Novela', id: 10766 },
  10768: { name: 'Guerra e Política', id: 10768 },
  37: { name: 'Faroeste', id: 37 },
};

interface Series {
  id: number;
  name: string;
  backdrop_path: string;
  poster_path: string;
  overview: string;
  vote_average: number;
  first_air_date: string;
  genre_ids: number[];
  number_of_seasons: number;
  number_of_episodes: number;
}

interface GenreSection {
  genreId: number;
  genreName: string;
  series: Series[];
}

const SeriesScreen: React.FC = () => {
  const router = useRouter();
  const [trendingSeries, setTrendingSeries] = useState<Series[]>([]);
  const [genreSections, setGenreSections] = useState<GenreSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchSeriesDetails = async (id: number): Promise<Series> => {
    try {
      const res = await fetch(`${BASE_URL}/tv/${id}?api_key=${API_KEY}&language=pt-BR`);
      const data = await res.json();
      return {
        id: data.id,
        name: data.name,
        backdrop_path: data.backdrop_path,
        poster_path: data.poster_path,
        overview: data.overview,
        vote_average: data.vote_average,
        first_air_date: data.first_air_date,
        genre_ids: data.genres.map((g: any) => g.id),
        number_of_seasons: data.number_of_seasons,
        number_of_episodes: data.number_of_episodes,
      };
    } catch (error) {
      console.error(`Erro ao buscar detalhes da série ${id}:`, error);
      return {
        id,
        name: 'Erro ao carregar',
        backdrop_path: '',
        poster_path: '',
        overview: '',
        vote_average: 0,
        first_air_date: '',
        genre_ids: [],
        number_of_seasons: 0,
        number_of_episodes: 0,
      };
    }
  };

  const fetchTrendingSeries = async (): Promise<Series[]> => {
    try {
      const res = await fetch(`${BASE_URL}/trending/tv/week?api_key=${API_KEY}&language=pt-BR`);
      const data = await res.json();
      const seriesWithDetails = await Promise.all(
        data.results.slice(0, 10).map((s: any) => fetchSeriesDetails(s.id))
      );
      return seriesWithDetails;
    } catch (error) {
      console.error('Erro ao buscar séries em tendência:', error);
      return [];
    }
  };

  const fetchSeriesByGenre = async (genreId: number): Promise<Series[]> => {
    try {
      const res = await fetch(
        `${BASE_URL}/discover/tv?api_key=${API_KEY}&language=pt-BR&with_genres=${genreId}&sort_by=popularity.desc`
      );
      const data = await res.json();
      const seriesWithDetails = await Promise.all(
        data.results.slice(0, 15).map((s: any) => fetchSeriesDetails(s.id))
      );
      return seriesWithDetails;
    } catch (error) {
      console.error(`Erro ao buscar séries do gênero ${genreId}:`, error);
      return [];
    }
  };

  const loadSeries = async () => {
    try {
      setLoading(true);
      const trending = await fetchTrendingSeries();
      setTrendingSeries(trending);

      const genrePromises = Object.entries(GENRES).map(async ([id, genreObj]) => {
        const series = await fetchSeriesByGenre(Number(id));
        return { genreId: Number(id), genreName: genreObj.name, series };
      });

      const genreResults = await Promise.all(genrePromises);
      setGenreSections(genreResults.filter(sec => sec.series.length > 0));
    } catch (error) {
      console.error('Erro ao carregar séries:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSeries();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSeries();
    setRefreshing(false);
  };

  const handleSeriesPress = (series: Series) => {
    router.push(`/content?type=series&id=${series.id}&title=${encodeURIComponent(series.name)}`);
  };

  const handleVerMaisPress = (genreId: number, genreName: string) => {
    router.push(`/catalog/series?genre=${genreId}&genreName=${encodeURIComponent(genreName)}`);
  };

  const renderSeriesCard = ({ item }: { item: Series }) => (
    <TouchableOpacity style={styles.seriesCard} onPress={() => handleSeriesPress(item)} activeOpacity={0.8}>
      <Image source={{ uri: `https://image.tmdb.org/t/p/w500${item.poster_path}` }} style={styles.seriesImage} />
      <Text style={styles.seriesTitle} numberOfLines={2}>{item.name}</Text>
      <View style={styles.seriesInfo}>
        <Text style={styles.seriesYear}>{item.first_air_date ? new Date(item.first_air_date).getFullYear() : '—'}</Text>
        <View style={styles.ratingContainer}>
          <Ionicons name="star" size={14} color="#FFD700" />
          <Text style={styles.ratingText}>{item.vote_average.toFixed(1)}</Text>
        </View>
      </View>
      <Text style={styles.episodeInfo}>
        {item.number_of_seasons} temporada{item.number_of_seasons > 1 ? 's' : ''} • {item.number_of_episodes} episódios
      </Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Carregando séries...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <ScrollView
        style={styles.scrollContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2FA8BF" colors={['#2FA8BF']} />}
      >
        <View style={styles.header}>
          <Image
            source={require('../assets/images/Logo.png')} // caminho para sua logo
            style={styles.logo}
            resizeMode="contain"
          />
          <TouchableOpacity style={styles.searchButton}>
            <Ionicons name="search" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
        <Text style={styles.pageTitle}>Séries</Text>
        {/* Trending */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Destaques da Semana</Text>
          <FlatList
            data={trendingSeries}
            renderItem={renderSeriesCard}
            keyExtractor={item => item.id.toString()}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          />
        </View>

        {/* Series por gênero */}
        {genreSections.map(section => (
          <View key={section.genreId} style={styles.genreSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{section.genreName}</Text>
              <TouchableOpacity onPress={() => handleVerMaisPress(section.genreId, section.genreName)}>
                <Text style={styles.verMaisText}>Ver Mais</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={section.series.slice(0, 15)}
              renderItem={renderSeriesCard}
              keyExtractor={item => `${section.genreId}-${item.id}`}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            />
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  scrollContainer: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: '#fff', fontSize: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  pageTitle: { fontSize: 24, fontWeight: 'bold', color: '#2FA8BF', marginBottom: 16, paddingHorizontal: 16 },
  logo: { width: 200, height: 80 },
  searchButton: { padding: 8 },
  section: { marginBottom: 32 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff', marginBottom: 12, paddingHorizontal: 16 },
  verMaisText: { fontSize: 14, color: '#2FA8BF', fontWeight: '600' },
  horizontalList: { paddingHorizontal: 16 },
  seriesCard: { width: CARD_WIDTH, marginRight: 16 },
  seriesImage: { width: '100%', height: CARD_WIDTH * 1.5, borderRadius: 8, marginBottom: 8 },
  seriesTitle: { fontSize: 14, fontWeight: '600', color: '#fff', marginBottom: 4, textAlign: 'center' },
  seriesInfo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  seriesYear: { fontSize: 12, color: '#999' },
  ratingContainer: { flexDirection: 'row', alignItems: 'center' },
  ratingText: { fontSize: 12, color: '#ccc', marginLeft: 4 },
  episodeInfo: { fontSize: 11, color: '#666', textAlign: 'center' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginBottom: 16 },
  genreSection: { marginBottom: 32 },
});

export default SeriesScreen;
