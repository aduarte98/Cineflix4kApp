import React, { useState, useEffect } from "react";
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
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";

const { width } = Dimensions.get("window");
const CARD_WIDTH = (width - 48) / 2;

const API_KEY = "c5c8e6e09d68c0e14442d88242f42487";
const BASE_URL = "https://api.themoviedb.org/3";

interface Anime {
  id: string;
  title: string;
  image: string;
  year?: string;
  rating?: number;
  episodes?: number;
  seasons?: number;
  status?: string;
  isFavorite?: boolean;
}

const AnimesScreen: React.FC = () => {
  const [animes, setAnimes] = useState<Anime[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadAnimes();
  }, []);

  const loadAnimes = async () => {
    try {
      setLoading(true);

      const res = await fetch(
        `${BASE_URL}/discover/tv?api_key=${API_KEY}&with_genres=16&language=pt-BR`
      );
      const data = await res.json();

      const animeDetails = await Promise.all(
        data.results.map(async (anime: any) => {
          const detailRes = await fetch(
            `${BASE_URL}/tv/${anime.id}?api_key=${API_KEY}&language=pt-BR`
          );
          const detail = await detailRes.json();

          return {
            id: anime.id.toString(),
            title: anime.name,
            image: anime.poster_path
              ? `https://image.tmdb.org/t/p/w500${anime.poster_path}`
              : "https://via.placeholder.com/300x450?text=Sem+Imagem",
            year: anime.first_air_date
              ? anime.first_air_date.split("-")[0]
              : "N/A",
            rating: anime.vote_average ? anime.vote_average.toFixed(1) : "N/A",
            episodes: detail.number_of_episodes,
            seasons: detail.number_of_seasons,
            status: traduzirStatus(detail.status),
          };
        })
      );

      setAnimes(animeDetails);
    } catch (error) {
      console.error("Erro ao carregar animes:", error);
    } finally {
      setLoading(false);
    }
  };

  const traduzirStatus = (status: string) => {
    switch (status) {
      case "Returning Series":
        return "Em andamento";
      case "Ended":
        return "Finalizado";
      case "Planned":
      case "In Production":
        return "Em breve";
      default:
        return "Desconhecido";
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAnimes();
    setRefreshing(false);
  };

  const handleAnimePress = (anime: Anime) => {
  router.push(
    `/content?type=anime&id=${anime.id}&title=${encodeURIComponent(anime.title)}`
  );
};


  const toggleFavorite = (animeId: string) => {
    setAnimes((prevAnimes) =>
      prevAnimes.map((anime) =>
        anime.id === animeId
          ? { ...anime, isFavorite: !anime.isFavorite }
          : anime
      )
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Em andamento":
        return "#00ff41";
      case "Finalizado":
        return "#ccc";
      case "Em breve":
        return "#ff6b35";
      default:
        return "#ccc";
    }
  };

  const renderAnimeCard = ({ item }: { item: Anime }) => (
    <TouchableOpacity
      style={styles.animeCard}
      onPress={() => handleAnimePress(item)}
      activeOpacity={0.8}
    >
      <View style={styles.imageContainer}>
        <Image source={{ uri: item.image }} style={styles.animeImage} />
        <View
          style={[
            styles.statusTag,
            { backgroundColor: getStatusColor(item.status!) },
          ]}
        >
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
        <TouchableOpacity
          style={styles.favoriteButton}
          onPress={() => toggleFavorite(item.id)}
        >
          <Ionicons
            name={item.isFavorite ? "heart" : "heart-outline"}
            size={20}
            color={item.isFavorite ? "#2FA8BF" : "#fff"}
          />
        </TouchableOpacity>
      </View>
      <Text style={styles.animeTitle} numberOfLines={2}>
        {item.title}
      </Text>
      <View style={styles.animeInfo}>
        <Text style={styles.animeYear}>{item.year}</Text>
        <View style={styles.ratingContainer}>
          <Ionicons name="star" size={14} color="#FFD700" />
          <Text style={styles.ratingText}>{item.rating}</Text>
        </View>
      </View>
      <Text style={styles.episodeInfo}>
        {item.seasons} Temp • {item.episodes} eps
      </Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Carregando animes...</Text>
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
            colors={["#2FA8BF"]}
          />
        }
      >
        {/* Header */}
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
        <Text style={styles.pageTitle}>Animes</Text>
        {/* Animes Grid */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Animes Populares</Text>
          <FlatList
            data={animes}
            renderItem={renderAnimeCard}
            keyExtractor={(item) => item.id}
            numColumns={2}
            scrollEnabled={false}
            contentContainerStyle={styles.animesGrid}
            columnWrapperStyle={styles.row}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  scrollContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#fff",
    fontSize: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#2FA8BF",
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  searchButton: {
    padding: 8,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 12,
    paddingHorizontal: 16,
  },
    logo: {
    width: 200, // ajuste o tamanho conforme necessário
    height: 80,
  },
  animesGrid: {
    paddingHorizontal: 16,
  },
  row: {
    justifyContent: "space-between",
  },
  animeCard: {
    width: CARD_WIDTH,
    marginBottom: 16,
  },
  imageContainer: {
    position: "relative",
    borderRadius: 8,
    overflow: "hidden",
    marginBottom: 8,
  },
  animeImage: {
    width: "100%",
    height: CARD_WIDTH * 1.5,
  },
  statusTag: {
    position: "absolute",
    top: 8,
    left: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#000",
  },
  favoriteButton: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 16,
    padding: 6,
  },
  animeTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 4,
  },
  animeInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  animeYear: {
    fontSize: 12,
    color: "#999",
  },
  ratingContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  ratingText: {
    fontSize: 12,
    color: "#ccc",
    marginLeft: 4,
  },
  episodeInfo: {
    fontSize: 11,
    color: "#666",
  },
});

export default AnimesScreen;
