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
import { useRouter, useLocalSearchParams  } from 'expo-router';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2;

// TMDB API Configuration
const API_KEY = 'c5c8e6e09d68c0e14442d88242f42487';
const BASE_URL = 'https://api.themoviedb.org/3';

// Movie genres from TMDB
const MOVIE_GENRES = [
  { id: 28, name: 'Ação' },
  { id: 35, name: 'Comédia' },
  { id: 36, name: 'História' },
  { id: 9648, name: 'Mistério' },
  { id: 37, name: 'Faroeste' },
  { id: 18, name: 'Drama' },
  { id: 27, name: 'Terror' },
  { id: 53, name: 'Suspense' },
  { id: 878, name: 'Ficção Científica' },
  { id: 12, name: 'Aventura' },
  { id: 16, name: 'Animação' },
  { id: 80, name: 'Crime' },
  { id: 10751, name: 'Família' },
  { id: 14, name: 'Fantasia' },
  { id: 99, name: 'Documentário' },
  { id: 10749, name: 'Romance' },
  { id: 10752, name: 'Guerra' },
];

interface Movie {
  id: number;
  title: string;
  poster_path: string;
  vote_average: number;
  release_date: string;
  overview: string;
  genre_ids: number[];
}

const FilmsCatalogScreen: React.FC = () => {
  const router = useRouter();
  const params = useLocalSearchParams();

  const genreParam = params.genre ? parseInt(params.genre as string) : null;
  const genreNameParam = params.genreName as string || '';
  const searchQueryParam = params.search as string || '';

  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [selectedGenre, setSelectedGenre] = useState<number | null>(genreParam);
  const [genreName, setGenreName] = useState<string | null>(genreNameParam);
  const [searchQuery] = useState(searchQueryParam);

  const fetchMovies = async (pageNum: number = 1, genreId?: number, search?: string) => {
    try {
      let url;

      if (search) {
        url = `${BASE_URL}/search/movie?api_key=${API_KEY}&language=pt-BR&query=${encodeURIComponent(search)}&page=${pageNum}`;
      } else if (genreId) {
        url = `${BASE_URL}/discover/movie?api_key=${API_KEY}&language=pt-BR&with_genres=${genreId}&sort_by=popularity.desc&page=${pageNum}`;
      } else {
        url = `${BASE_URL}/movie/popular?api_key=${API_KEY}&language=pt-BR&page=${pageNum}`;
      }

      const response = await fetch(url);
      const data = await response.json();

      if (pageNum === 1) {
        setMovies(data.results);
      } else {
        setMovies(prev => [...prev, ...data.results]);
      }

      setHasMore(pageNum < data.total_pages && pageNum < 50);
    } catch (error) {
      console.error('Erro ao buscar filmes:', error);
    }
  };

  const loadMoreMovies = async () => {
    if (loading || !hasMore) return;

    setLoading(true);
    const nextPage = page + 1;
    await fetchMovies(nextPage, selectedGenre || undefined, searchQuery);
    setPage(nextPage);
    setLoading(false);
  };

  const handleGenreChange = async (genreId: number | null) => {
    setSelectedGenre(genreId);
    const genreObj = MOVIE_GENRES.find(g => g.id === genreId);
    setGenreName(genreObj ? genreObj.name : null);
    setPage(1);
    setLoading(true);
    await fetchMovies(1, genreId || undefined);
    setLoading(false);
  };

  useEffect(() => {
    const loadInitialData = async () => {
      setLoading(true);
      await fetchMovies(1, selectedGenre || undefined, searchQuery);
      setLoading(false);
    };
    loadInitialData();
  }, []);

  // Observa alterações nos parâmetros de URL
  useEffect(() => {
    const fetchByGenre = async () => {
      if (genreParam) {
        setSelectedGenre(genreParam);
        setGenreName(genreNameParam);
        await fetchMovies(1, genreParam);
      } else {
        setSelectedGenre(null);
        setGenreName(null);
        await fetchMovies(1);
      }
    };
    fetchByGenre();
  }, [genreParam, genreNameParam]);

  const handleMoviePress = (movie: Movie) => {
    router.push(`/content?type=movie&id=${movie.id}&title=${encodeURIComponent(movie.title)}`);
  };

  const renderMovieCard = ({ item }: { item: Movie }) => (
    <TouchableOpacity
      style={styles.movieCard}
      onPress={() => handleMoviePress(item)}
      activeOpacity={0.8}
    >
      <Image
        source={{ uri: `https://image.tmdb.org/t/p/w500${item.poster_path}` }}
        style={styles.movieImage}
      />
      <View style={styles.movieInfo}>
        <Text style={styles.movieTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <View style={styles.movieMeta}>
          <View style={styles.ratingContainer}>
            <Ionicons name="star" size={12} color="#FFD700" />
            <Text style={styles.ratingText}>{item.vote_average.toFixed(1)}</Text>
          </View>
          <Text style={styles.yearText}>
            {item.release_date ? new Date(item.release_date).getFullYear() : 'N/A'}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderGenreFilter = (genre: { id: number; name: string }) => (
    <TouchableOpacity
      key={genre.id}
      style={[styles.genreButton, selectedGenre === genre.id && styles.selectedGenre]}
      onPress={() => handleGenreChange(genre.id)}
    >
      <Text style={[styles.genreText, selectedGenre === genre.id && styles.selectedGenreText]}>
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
    if (selectedGenre && genreName) return `Filmes de ${genreName}`;
    return 'Catálogo de Filmes';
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
              style={[styles.genreButton, selectedGenre === null && styles.selectedGenre]}
              onPress={() => handleGenreChange(null)}
            >
              <Text style={[styles.genreText, selectedGenre === null && styles.selectedGenreText]}>
                Todos
              </Text>
            </TouchableOpacity>
            {MOVIE_GENRES.map(renderGenreFilter)}
          </ScrollView>
        </View>
      )}

      {/* Movies Grid */}
      <FlatList
        data={movies}
        renderItem={renderMovieCard}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={styles.row}
        onEndReached={loadMoreMovies}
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
  grid: { paddingHorizontal: 16, paddingTop: 12 },
  row: { justifyContent: 'space-between' },
  movieCard: { width: CARD_WIDTH, marginBottom: 20 },
  movieImage: { width: '100%', height: CARD_WIDTH * 1.5, borderRadius: 8, backgroundColor: '#333' },
  movieInfo: { marginTop: 8 },
  movieTitle: { color: '#fff', fontSize: 14, fontWeight: '600', marginBottom: 4 },
  movieMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ratingContainer: { flexDirection: 'row', alignItems: 'center' },
  ratingText: { color: '#FFD700', fontSize: 12, marginLeft: 4, fontWeight: '600' },
  yearText: { color: '#999', fontSize: 12 },
  footerLoader: { paddingVertical: 20, alignItems: 'center' },
});

export default FilmsCatalogScreen;
