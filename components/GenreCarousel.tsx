import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 64) / 2.2;

interface Movie {
  id: number;
  title: string;
  poster_path: string;
  vote_average: number;
  release_date: string;
}

interface GenreCarouselProps {
  genre: string;
  genreId?: number;
  items: Movie[];
  onSeeMore?: () => void;
  showSeeMore?: boolean;
}

const GenreCarousel: React.FC<GenreCarouselProps> = ({
  genre,
  genreId,
  items,
  onSeeMore,
  showSeeMore = true,
}) => {
  const router = useRouter();
  const [imageLoading, setImageLoading] = useState<{ [key: number]: boolean }>({});

  const handleMoviePress = useCallback((movie: Movie) => {
    router.push(`/content?type=movie&id=${movie.id}&title=${encodeURIComponent(movie.title)}`);
  }, [router]);

  const handleImageLoadStart = useCallback((movieId: number) => {
    setImageLoading(prev => ({ ...prev, [movieId]: true }));
  }, []);

  const handleImageLoadEnd = useCallback((movieId: number) => {
    setImageLoading(prev => ({ ...prev, [movieId]: false }));
  }, []);

  const handleSeeMorePress = useCallback(() => {
    if (onSeeMore) {
      onSeeMore();
    } else if (genreId) {
      router.push(`/catalog/films?genre=${genreId}&genreName=${encodeURIComponent(genre)}`);
    }
  }, [onSeeMore, genreId, genre, router]);

  const renderMovieCard = useCallback(({ item }: { item: Movie }) => (
    <TouchableOpacity
      style={styles.movieCard}
      onPress={() => handleMoviePress(item)}
      activeOpacity={0.8}
    >
      <View style={styles.imageContainer}>
        {imageLoading[item.id] && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="small" color="#2FA8BF" />
          </View>
        )}
        <Image 
          source={{ uri: `https://image.tmdb.org/t/p/w500${item.poster_path}` }}
          style={styles.movieImage}
          onLoadStart={() => handleImageLoadStart(item.id)}
          onLoadEnd={() => handleImageLoadEnd(item.id)}
          onError={() => handleImageLoadEnd(item.id)}
        />
      </View>
      <Text style={styles.movieTitle} numberOfLines={2}>
        {item.title}
      </Text>
      <View style={styles.movieInfo}>
        <Text style={styles.movieYear}>
          {new Date(item.release_date).getFullYear()}
        </Text>
        <View style={styles.ratingContainer}>
          <Ionicons name="star" size={14} color="#FFD700" />
          <Text style={styles.ratingText}>{item.vote_average.toFixed(1)}</Text>
        </View>
      </View>
    </TouchableOpacity>
  ), [handleMoviePress, imageLoading, handleImageLoadStart, handleImageLoadEnd]);

  const renderSeeMoreCard = useCallback(() => (
    <TouchableOpacity
      style={[styles.movieCard, styles.seeMoreCard]}
      onPress={handleSeeMorePress}
      activeOpacity={0.8}
    >
      <View style={[styles.imageContainer, styles.seeMoreContainer]}>
        <Ionicons name="add-circle-outline" size={40} color="#2FA8BF" />
        <Text style={styles.seeMoreText}>Ver Mais</Text>
        <Text style={styles.seeMoreSubtext}>{genre}</Text>
      </View>
    </TouchableOpacity>
  ), [handleSeeMorePress, genre]);

  const dataWithSeeMore = useMemo(() => {
    if (!items || items.length === 0) {
      return [];
    }
    const data = [...items];
    if (showSeeMore) {
      // Adiciona um item "sentinela" no final da array.
      // Ele deve ter um 'id' único para não haver conflito com os filmes reais.
      data.push({
        id: -1,
        title: 'Ver Mais',
        poster_path: '',
        vote_average: 0,
        release_date: '',
      });
    }
    return data;
  }, [items, showSeeMore]);

  const renderItem = useCallback(({ item }: { item: Movie }) => {
    // Verifica se o item é o "Ver Mais" com base no ID
    if (item.id === -1) {
      return renderSeeMoreCard();
    }
    return renderMovieCard({ item });
  }, [renderMovieCard, renderSeeMoreCard]);

  if (!items || items.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.genreTitle}>{genre}</Text>
        {showSeeMore && (
          <TouchableOpacity onPress={handleSeeMorePress}>
            <Text style={styles.verMaisText}>Ver Mais</Text>
          </TouchableOpacity>
        )}
      </View>
      <FlatList
        data={dataWithSeeMore}
        renderItem={renderItem}
        keyExtractor={(item) => `${genre}-${item.id}`}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.horizontalList}
        removeClippedSubviews={true}
        maxToRenderPerBatch={10}
        initialNumToRender={5}
        windowSize={10}
        decelerationRate="fast"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 32,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  genreTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  verMaisText: {
    fontSize: 14,
    color: '#2FA8BF',
    fontWeight: '600',
  },
  horizontalList: {
    paddingHorizontal: 16,
  },
  movieCard: {
    width: CARD_WIDTH,
    marginRight: 16,
  },
  seeMoreCard: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageContainer: {
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 8,
    position: 'relative',
  },
  seeMoreContainer: {
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
    height: CARD_WIDTH * 1.5,
    borderStyle: 'dashed',
    borderWidth: 2,
    borderColor: '#2FA8BF',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  movieImage: {
    width: '100%',
    height: CARD_WIDTH * 1.5,
  },
  movieTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
    textAlign: 'center',
  },
  movieInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  movieYear: {
    fontSize: 12,
    color: '#999',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 12,
    color: '#ccc',
    marginLeft: 4,
  },
  seeMoreText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2FA8BF',
    marginTop: 8,
    textAlign: 'center',
  },
  seeMoreSubtext: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
    textAlign: 'center',
  },
});

export default GenreCarousel;