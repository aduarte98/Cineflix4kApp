import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  Dimensions,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter, useLocalSearchParams } from 'expo-router';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2;

// TMDB API Configuration
const API_KEY = 'c5c8e6e09d68c0e14442d88242f42487';
const BASE_URL = 'https://api.themoviedb.org/3';

// TV Show genres from TMDB
const SERIES_GENRES = [
  { id: 10759, name: 'Ação e Aventura' },
  { id: 35, name: 'Comédia' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentário' },
  { id: 18, name: 'Drama' },
  { id: 10751, name: 'Família' },
  { id: 10762, name: 'Infantil' },
  { id: 9648, name: 'Mistério' },
  { id: 10765, name: 'Ficção Científica e Fantasia' },
  { id: 10766, name: 'Novela' },
  { id: 10768, name: 'Guerra e Política' },
  { id: 37, name: 'Faroeste' },
];

interface Series {
  id: number;
  name: string;
  poster_path: string;
  vote_average: number;
  first_air_date: string;
  genre_ids: number[];
}

const SeriesCatalogScreen: React.FC = () => {
  const router = useRouter();
  const params = useLocalSearchParams();

  const [series, setSeries] = useState<Series[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [selectedGenre, setSelectedGenre] = useState<number | null>(
    params.genre ? parseInt(params.genre as string) : null
  );
  const [genreName, setGenreName] = useState<string | null>(
    params.genreName as string || null
  );
  const [searchQuery] = useState(params.search as string || '');

  const fetchSeries = async (pageNum: number = 1, genreId?: number, search?: string) => {
    try {
      let url;
      if (search) {
        url = `${BASE_URL}/search/tv?api_key=${API_KEY}&language=pt-BR&query=${encodeURIComponent(search)}&page=${pageNum}`;
      } else if (genreId) {
        url = `${BASE_URL}/discover/tv?api_key=${API_KEY}&language=pt-BR&with_genres=${genreId}&sort_by=popularity.desc&page=${pageNum}`;
      } else {
        url = `${BASE_URL}/tv/popular?api_key=${API_KEY}&language=pt-BR&page=${pageNum}`;
      }

      const response = await fetch(url);
      const data = await response.json();

      if (pageNum === 1) setSeries(data.results);
      else setSeries(prev => [...prev, ...data.results]);

      setHasMore(pageNum < data.total_pages && pageNum < 50);
    } catch (error) {
      console.error('Erro ao buscar séries:', error);
    }
  };

  const loadMoreSeries = async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    const nextPage = page + 1;
    await fetchSeries(nextPage, selectedGenre || undefined, searchQuery);
    setPage(nextPage);
    setLoading(false);
  };

  const handleGenreChange = async (genreId: number | null) => {
    setSelectedGenre(genreId);
    const genreObj = SERIES_GENRES.find(g => g.id === genreId);
    setGenreName(genreObj ? genreObj.name : null);
    setPage(1);
    setLoading(true);
    await fetchSeries(1, genreId || undefined);
    setLoading(false);
  };

  // Atualiza ao vir de "ver mais" do carrossel
  useEffect(() => {
    const fetchByGenre = async () => {
      const genreParam = params.genre ? parseInt(params.genre as string) : null;
      const genreNameParam = params.genreName as string || null;

      if (genreParam) {
        setSelectedGenre(genreParam);
        setGenreName(genreNameParam);
        setPage(1);
        setLoading(true);
        await fetchSeries(1, genreParam);
        setLoading(false);
      } else {
        setSelectedGenre(null);
        setGenreName(null);
        setPage(1);
        setLoading(true);
        await fetchSeries(1);
        setLoading(false);
      }
    };
    fetchByGenre();
  }, [params.genre, params.genreName]);

  const handleSeriesPress = (serie: Series) => {
    router.push(`/content?type=series&id=${serie.id}&title=${encodeURIComponent(serie.name)}`);
  };

  const renderSeriesCard = ({ item }: { item: Series }) => (
    <TouchableOpacity
      style={styles.seriesCard}
      onPress={() => handleSeriesPress(item)}
      activeOpacity={0.8}
    >
      <Image 
        source={{ uri: `https://image.tmdb.org/t/p/w500${item.poster_path}` }}
        style={styles.seriesImage}
      />
      <View style={styles.seriesInfo}>
        <Text style={styles.seriesTitle} numberOfLines={2}>
          {item.name}
        </Text>
        <View style={styles.seriesMeta}>
          <View style={styles.ratingContainer}>
            <Ionicons name="star" size={12} color="#FFD700" />
            <Text style={styles.ratingText}>{item.vote_average.toFixed(1)}</Text>
          </View>
          <Text style={styles.yearText}>
            {item.first_air_date ? new Date(item.first_air_date).getFullYear() : 'N/A'}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderGenreFilter = (genre: { id: number; name: string }) => (
    <TouchableOpacity
      key={genre.id}
      style={[
        styles.genreButton,
        selectedGenre === genre.id && styles.selectedGenre
      ]}
      onPress={() => handleGenreChange(genre.id)}
    >
      <Text
        style={[
          styles.genreText,
          selectedGenre === genre.id && styles.selectedGenreText
        ]}
      >
        {genre.name}
      </Text>
    </TouchableOpacity>
  );

  const renderFooter = () => {
    if (!loading) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="large" color="#2FA8BF" />
      </View>
    );
  };

  const getTitle = () => {
    if (searchQuery) return `Resultados para "${searchQuery}"`;
    if (selectedGenre && genreName) return `Séries de ${genreName}`;
    return 'Catálogo de Séries';
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{getTitle()}</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Genre Filters */}
      {!searchQuery && (
        <View style={styles.filtersSection}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersContainer}
          >
            <TouchableOpacity
              style={[
                styles.genreButton,
                selectedGenre === null && styles.selectedGenre
              ]}
              onPress={() => handleGenreChange(null)}
            >
              <Text
                style={[
                  styles.genreText,
                  selectedGenre === null && styles.selectedGenreText
                ]}
              >
                Todos
              </Text>
            </TouchableOpacity>
            {SERIES_GENRES.map(renderGenreFilter)}
          </ScrollView>
        </View>
      )}

      {/* Series Grid */}
      <FlatList
        data={series}
        renderItem={renderSeriesCard}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2}
        contentContainerStyle={styles.seriesGrid}
        columnWrapperStyle={styles.row}
        onEndReached={loadMoreSeries}
        onEndReachedThreshold={0.1}
        ListFooterComponent={renderFooter}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  backButton: { padding: 8 },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold', flex: 1, textAlign: 'center' },
  placeholder: { width: 40 },
  filtersSection: { paddingVertical: 12 },
  filtersContainer: { paddingHorizontal: 16 },
  genreButton: { paddingHorizontal: 16, paddingVertical: 8, marginRight: 8, borderRadius: 20, backgroundColor: '#333' },
  selectedGenre: { backgroundColor: '#2FA8BF' },
  genreText: { color: '#ccc', fontSize: 14, fontWeight: '600' },
  selectedGenreText: { color: '#fff' },
  seriesGrid: { paddingHorizontal: 16, paddingTop: 12 },
  row: { justifyContent: 'space-between' },
  seriesCard: { width: CARD_WIDTH, marginBottom: 20 },
  seriesImage: { width: '100%', height: CARD_WIDTH * 1.5, borderRadius: 8, backgroundColor: '#333' },
  seriesInfo: { marginTop: 8 },
  seriesTitle: { color: '#fff', fontSize: 14, fontWeight: '600', marginBottom: 4 },
  seriesMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ratingContainer: { flexDirection: 'row', alignItems: 'center' },
  ratingText: { color: '#FFD700', fontSize: 12, marginLeft: 4, fontWeight: '600' },
  yearText: { color: '#999', fontSize: 12 },
  footerLoader: { paddingVertical: 20, alignItems: 'center' },
});

export default SeriesCatalogScreen;
