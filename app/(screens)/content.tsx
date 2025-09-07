import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { WebView } from 'react-native-webview';

const { width } = Dimensions.get('window');

// TMDB API Configuration
const API_KEY = 'c5c8e6e09d68c0e14442d88242f42487';
const BASE_URL = 'https://api.themoviedb.org/3';

interface ContentDetails {
  id: number;
  title?: string;
  name?: string;
  overview: string;
  poster_path: string;
  backdrop_path: string;
  vote_average: number;
  release_date?: string;
  first_air_date?: string;
  runtime?: number;
  number_of_seasons?: number;
  number_of_episodes?: number;
  genres: { id: number; name: string }[];
  production_companies: { id: number; name: string; logo_path: string }[];
  spoken_languages: { iso_639_1: string; name: string }[];
}

interface StreamingServer {
  name: string;
  url: string;
  quality: string;
}

const ContentDetailsScreen: React.FC = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  
  const contentType = params.type as string;
  const contentId = params.id as string;
  const contentTitle = params.title as string;

  const [content, setContent] = useState<ContentDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedServer, setSelectedServer] = useState(0);
  const [showPlayer, setShowPlayer] = useState(false);
  const [userRating, setUserRating] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);

  // Mock streaming servers (would come from your backend)
  const streamingServers: StreamingServer[] = [
    {
      name: 'SuperFlix API',
      url: `https://superflixapi.life/${contentType === 'movie' ? 'filme' : 'serie'}/${contentId}`,
      quality: 'HD'
    },
    {
      name: 'Rei dos Canais',
      url: `https://reidoscanais.pro/embed/?id=${contentType}-${contentId}`,
      quality: 'HD'
    },
    {
      name: 'FilmesVOD',
      url: `https://filmesvod.pro/embed/${contentType}/${contentId}`,
      quality: 'FHD'
    },
    {
      name: 'CineFlix Pro',
      url: `https://cineflix.pro/player/${contentType}/${contentId}`,
      quality: '4K'
    }
  ];

  const fetchContentDetails = async () => {
    try {
      const endpoint = contentType === 'movie' ? 'movie' : 'tv';
      const response = await fetch(
        `${BASE_URL}/${endpoint}/${contentId}?api_key=${API_KEY}&language=pt-BR`
      );
      const data = await response.json();
      setContent(data);
    } catch (error) {
      console.error('Erro ao buscar detalhes:', error);
      Alert.alert('Erro', 'Não foi possível carregar os detalhes do conteúdo');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContentDetails();
  }, [contentId, contentType]);

  const handlePlay = () => {
    setShowPlayer(true);
  };

  const handleServerChange = (serverIndex: number) => {
    setSelectedServer(serverIndex);
  };

  const handleRating = (rating: number) => {
    setUserRating(rating);
    Alert.alert('Avaliação', `Você avaliou com ${rating} estrelas!`);
  };

  const toggleFavorite = () => {
    setIsFavorite(!isFavorite);
    Alert.alert(
      'Favoritos', 
      isFavorite ? 'Removido dos favoritos' : 'Adicionado aos favoritos'
    );
  };

  const renderRatingStars = () => {
    return (
      <View style={styles.ratingStars}>
        {[1, 2, 3, 4, 5].map((star) => (
          <TouchableOpacity
            key={star}
            onPress={() => handleRating(star)}
            style={styles.starButton}
          >
            <Ionicons
              name={star <= userRating ? 'star' : 'star-outline'}
              size={24}
              color="#FFD700"
            />
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderServerButtons = () => {
    return (
      <View style={styles.serversContainer}>
        <Text style={styles.serversTitle}>Escolha o Servidor:</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {streamingServers.map((server, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.serverButton,
                selectedServer === index && styles.selectedServer
              ]}
              onPress={() => handleServerChange(index)}
            >
              <Text
                style={[
                  styles.serverText,
                  selectedServer === index && styles.selectedServerText
                ]}
              >
                {server.name}
              </Text>
              <Text style={styles.qualityText}>{server.quality}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Carregando detalhes...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!content) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Conteúdo não encontrado</Text>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backButtonText}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (showPlayer) {
    return (
      <SafeAreaView style={styles.playerContainer}>
        <StatusBar style="light" />
        <View style={styles.playerHeader}>
          <TouchableOpacity onPress={() => setShowPlayer(false)} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.playerTitle}>{content.title || content.name}</Text>
        </View>
        <WebView
          source={{ uri: streamingServers[selectedServer].url }}
          style={styles.webview}
          allowsFullscreenVideo={true}
          mediaPlaybackRequiresUserAction={false}
          javaScriptEnabled={true}
          domStorageEnabled={true}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <ScrollView style={styles.scrollContainer}>
        {/* Header with backdrop */}
        <View style={styles.backdropContainer}>
          <Image 
            source={{ uri: `https://image.tmdb.org/t/p/original${content.backdrop_path}` }}
            style={styles.backdropImage}
          />
          <View style={styles.backdropOverlay}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity onPress={toggleFavorite} style={styles.favoriteButton}>
              <Ionicons 
                name={isFavorite ? 'heart' : 'heart-outline'} 
                size={24} 
                color={isFavorite ? '#2FA8BF' : '#fff'} 
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Content Details */}
        <View style={styles.contentContainer}>
          <View style={styles.contentHeader}>
            <Image 
              source={{ uri: `https://image.tmdb.org/t/p/w500${content.poster_path}` }}
              style={styles.posterImage}
            />
            <View style={styles.contentInfo}>
              <Text style={styles.contentTitle}>{content.title || content.name}</Text>
              
              <View style={styles.ratingContainer}>
                <Ionicons name="star" size={16} color="#FFD700" />
                <Text style={styles.ratingText}>{content.vote_average.toFixed(1)}</Text>
                <Text style={styles.ratingCount}>TMDB</Text>
              </View>

              <Text style={styles.releaseDate}>
                {content.release_date ? 
                  new Date(content.release_date).getFullYear() : 
                  content.first_air_date ? new Date(content.first_air_date).getFullYear() : 'N/A'
                }
              </Text>

              {contentType === 'movie' && content.runtime && (
                <Text style={styles.runtime}>{content.runtime} min</Text>
              )}

              {contentType !== 'movie' && (
                <Text style={styles.episodeInfo}>
                  {content.number_of_seasons} temporadas • {content.number_of_episodes} episódios
                </Text>
              )}

              <View style={styles.genresContainer}>
                {content.genres.slice(0, 3).map((genre) => (
                  <View key={genre.id} style={styles.genreTag}>
                    <Text style={styles.genreText}>{genre.name}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          {/* Play Button */}
          <TouchableOpacity style={styles.playButton} onPress={handlePlay}>
            <Ionicons name="play" size={24} color="#fff" />
            <Text style={styles.playButtonText}>Assistir Agora</Text>
          </TouchableOpacity>

          {/* Servers Selection */}
          {renderServerButtons()}

          {/* User Rating */}
          <View style={styles.userRatingContainer}>
            <Text style={styles.userRatingTitle}>Sua Avaliação:</Text>
            {renderRatingStars()}
          </View>

          {/* Synopsis */}
          <View style={styles.synopsisContainer}>
            <Text style={styles.synopsisTitle}>Sinopse</Text>
            <Text style={styles.synopsisText}>{content.overview || 'Sinopse não disponível.'}</Text>
          </View>

          {/* Additional Info */}
          <View style={styles.additionalInfo}>
            <Text style={styles.infoTitle}>Informações Adicionais</Text>
            
            {content.spoken_languages.length > 0 && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Idiomas:</Text>
                <Text style={styles.infoValue}>
                  {content.spoken_languages.map(lang => lang.name).join(', ')}
                </Text>
              </View>
            )}

            {content.production_companies.length > 0 && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Produção:</Text>
                <Text style={styles.infoValue}>
                  {content.production_companies.slice(0, 2).map(company => company.name).join(', ')}
                </Text>
              </View>
            )}
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>CineFlix4K • Seu streaming favorito</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  playerContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  scrollContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: '#fff',
    fontSize: 18,
    marginBottom: 20,
  },
  backdropContainer: {
    position: 'relative',
    height: 240,
  },
  backdropImage: {
    width: '100%',
    height: '100%',
  },
  backdropOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.3)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 16,
    paddingTop: 48,
  },
  backButton: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 8,
  },
  favoriteButton: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 8,
  },
  contentContainer: {
    padding: 16,
  },
  contentHeader: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  posterImage: {
    width: 120,
    height: 180,
    borderRadius: 8,
    marginRight: 16,
  },
  contentInfo: {
    flex: 1,
  },
  contentTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  ratingText: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  ratingCount: {
    color: '#999',
    fontSize: 12,
    marginLeft: 8,
  },
  releaseDate: {
    color: '#ccc',
    fontSize: 14,
    marginBottom: 4,
  },
  runtime: {
    color: '#ccc',
    fontSize: 14,
    marginBottom: 8,
  },
  episodeInfo: {
    color: '#ccc',
    fontSize: 14,
    marginBottom: 8,
  },
  genresContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  genreTag: {
    backgroundColor: '#333',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
    marginBottom: 4,
  },
  genreText: {
    color: '#fff',
    fontSize: 12,
  },
  playButton: {
    backgroundColor: '#2FA8BF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 8,
    marginBottom: 24,
  },
  playButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  serversContainer: {
    marginBottom: 24,
  },
  serversTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  serverButton: {
    backgroundColor: '#333',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    marginRight: 12,
    alignItems: 'center',
  },
  selectedServer: {
    backgroundColor: '#2FA8BF',
  },
  serverText: {
    color: '#ccc',
    fontSize: 14,
    fontWeight: '600',
  },
  selectedServerText: {
    color: '#fff',
  },
  qualityText: {
    color: '#FFD700',
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 2,
  },
  userRatingContainer: {
    marginBottom: 24,
  },
  userRatingTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  ratingStars: {
    flexDirection: 'row',
  },
  starButton: {
    marginRight: 8,
  },
  synopsisContainer: {
    marginBottom: 24,
  },
  synopsisTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  synopsisText: {
    color: '#ccc',
    fontSize: 16,
    lineHeight: 24,
  },
  additionalInfo: {
    marginBottom: 24,
  },
  infoTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  infoLabel: {
    color: '#999',
    fontSize: 14,
    width: 80,
  },
  infoValue: {
    color: '#ccc',
    fontSize: 14,
    flex: 1,
  },
  playerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  closeButton: {
    marginRight: 16,
  },
  playerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },
  webview: {
    flex: 1,
  },
  footer: {
    paddingVertical: 24,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  footerText: {
    color: '#666',
    fontSize: 14,
  },
  backButtonText: {
    color: '#2FA8BF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default ContentDetailsScreen;