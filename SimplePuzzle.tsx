import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Alert,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');
const GRID_SIZE = 3;
const GAME_BOARD_SIZE = Math.min(width - 40, height * 0.4);
const TILE_SIZE = GAME_BOARD_SIZE / GRID_SIZE;

interface SimplePuzzleProps {
  onBack?: () => void;
}

const puzzleImages = [
  'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=300&h=300&fit=crop',
  'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=300&h=300&fit=crop', 
  'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=300&h=300&fit=crop',
  'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?w=300&h=300&fit=crop',
];

export default function SimplePuzzle({ onBack }: SimplePuzzleProps = {}) {
  const [tiles, setTiles] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [time, setTime] = useState(0);
  const [isWon, setIsWon] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);

  useEffect(() => {
    initializeGame();
  }, [selectedImage]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (gameStarted && !isWon) {
      interval = setInterval(() => {
        setTime(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [gameStarted, isWon]);

  const initializeGame = () => {
    const initialTiles = Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => i);
    const shuffledTiles = shuffleTiles(initialTiles);
    setTiles(shuffledTiles);
    setMoves(0);
    setTime(0);
    setIsWon(false);
    setGameStarted(false);
  };

  const shuffleTiles = (tiles: number[]): number[] => {
    const shuffled = [...tiles];
    for (let i = 0; i < 1000; i++) {
      const emptyIndex = shuffled.indexOf(0);
      const validMoves = getValidMoves(emptyIndex);
      if (validMoves.length > 0) {
        const randomMove = validMoves[Math.floor(Math.random() * validMoves.length)];
        [shuffled[emptyIndex], shuffled[randomMove]] = [shuffled[randomMove], shuffled[emptyIndex]];
      }
    }
    return shuffled;
  };

  const getValidMoves = (emptyIndex: number): number[] => {
    const validMoves: number[] = [];
    const row = Math.floor(emptyIndex / GRID_SIZE);
    const col = emptyIndex % GRID_SIZE;

    if (row > 0) validMoves.push((row - 1) * GRID_SIZE + col);
    if (row < GRID_SIZE - 1) validMoves.push((row + 1) * GRID_SIZE + col);
    if (col > 0) validMoves.push(row * GRID_SIZE + (col - 1));
    if (col < GRID_SIZE - 1) validMoves.push(row * GRID_SIZE + (col + 1));

    return validMoves;
  };

  const handleTilePress = (index: number) => {
    if (isWon) return;
    
    if (!gameStarted) setGameStarted(true);

    const emptyIndex = tiles.indexOf(0);
    const validMoves = getValidMoves(emptyIndex);

    if (validMoves.includes(index)) {
      const newTiles = [...tiles];
      [newTiles[emptyIndex], newTiles[index]] = [newTiles[index], newTiles[emptyIndex]];
      
      setTiles(newTiles);
      setMoves(prev => prev + 1);

      const winCondition = Array.from({ length: GRID_SIZE * GRID_SIZE - 1 }, (_, i) => i + 1);
      winCondition.push(0);
      
      if (JSON.stringify(newTiles) === JSON.stringify(winCondition)) {
        setIsWon(true);
        setTimeout(() => {
          Alert.alert(
            '🎉 Puzzle Solved!',
            `Great job! You solved it in ${moves + 1} moves and ${formatTime(time)}!`,
            [
              { text: 'Play Again', onPress: initializeGame },
              { text: 'Next Image', onPress: () => setSelectedImage((prev) => (prev + 1) % puzzleImages.length) }
            ]
          );
        }, 500);
      }
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getTileColor = (value: number) => {
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
      '#DDA0DD', '#98D8E8', '#F7DC6F', '#BB8FCE'
    ];
    return colors[(value - 1) % colors.length];
  };

  const getTileStyle = (value: number, index: number) => {
    if (value === 0) {
      return [styles.tile, styles.emptyTile];
    }
    
    return [
      styles.tile,
      styles.imageTile,
    ];
  };

  const renderTile = (value: number, index: number) => {
    if (value === 0) {
      return (
        <View key={index} style={[styles.tile, styles.emptyTile]} />
      );
    }

    const row = Math.floor((value - 1) / GRID_SIZE);
    const col = (value - 1) % GRID_SIZE;
    const tileSize = (GAME_BOARD_SIZE - 20) / 3;
    
    return (
      <TouchableOpacity
        key={index}
        style={getTileStyle(value, index)}
        onPress={() => handleTilePress(index)}
        activeOpacity={0.7}
      >
        {/* Image container with proper clipping */}
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: puzzleImages[selectedImage] }}
            style={[
              styles.pieceImage,
              {
                width: tileSize * 3,
                height: tileSize * 3,
                left: -col * tileSize,
                top: -row * tileSize,
              }
            ]}
            resizeMode="cover"
          />
        </View>
        
        {/* Fallback colored background */}
        <View style={[styles.tileBackground, { backgroundColor: getTileColor(value) }]} />
        
        {/* Tile number */}
        <Text style={styles.tileNumber}>{value}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <LinearGradient
      colors={['#667eea', '#764ba2', '#f093fb']}
      style={styles.container}
    >
      <View style={styles.header}>
        {onBack && (
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
        )}
        <Text style={styles.title}>Picture Puzzle</Text>
        <TouchableOpacity onPress={initializeGame} style={styles.shuffleButton}>
          <Ionicons name="refresh" size={24} color="white" />
        </TouchableOpacity>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Ionicons name="images" size={20} color="white" />
          <Text style={styles.statText}>{selectedImage + 1}/{puzzleImages.length}</Text>
          <Text style={styles.statLabel}>Image</Text>
        </View>
        
        <View style={styles.statCard}>
          <Ionicons name="footsteps" size={20} color="white" />
          <Text style={styles.statText}>{moves}</Text>
          <Text style={styles.statLabel}>Moves</Text>
        </View>
        
        <View style={styles.statCard}>
          <Ionicons name="time" size={20} color="white" />
          <Text style={styles.statText}>{formatTime(time)}</Text>
          <Text style={styles.statLabel}>Time</Text>
        </View>
      </View>

      <View style={styles.referenceImageContainer}>
        <Text style={styles.referenceLabel}>Reference:</Text>
        <Image
          source={{ uri: puzzleImages[selectedImage] }}
          style={styles.referenceImage}
          resizeMode="cover"
        />
      </View>

      <View style={styles.mainContent}>
        <View style={styles.gameBoardContainer}>
          <View style={styles.gameBoard}>
            {tiles.map((value, index) => renderTile(value, index))}
          </View>
        </View>

        {isWon && (
          <View style={styles.winContainer}>
            <Text style={styles.winText}>🎉 Puzzle Complete! 🎉</Text>
          </View>
        )}
      </View>

      <View style={styles.bottomSection}>
        <View style={styles.imageSelector}>
          {puzzleImages.map((imageUri, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.imageOption,
                selectedImage === index && styles.selectedImageOption
              ]}
              onPress={() => setSelectedImage(index)}
            >
              <Image source={{ uri: imageUri }} style={styles.thumbnailImage} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.instructions}>
          <Text style={styles.instructionText}>
            Tap tiles next to the empty space to move them
          </Text>
          <Text style={styles.goalText}>
            Arrange pieces in order from 1-8 with empty space at bottom right
          </Text>
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 50,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginBottom: 10,
  },
  backButton: {
    padding: 10,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: 'white',
  },
  shuffleButton: {
    padding: 10,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  statCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12,
    padding: 8,
    minWidth: 70,
  },
  statText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 2,
  },
  statLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  referenceImageContainer: {
    alignItems: 'center',
    marginBottom: 15,
  },
  referenceLabel: {
    fontSize: 14,
    color: 'white',
    marginBottom: 6,
    fontWeight: '600',
  },
  referenceImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  mainContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gameBoardContainer: {
    padding: 10,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gameBoard: {
    width: GAME_BOARD_SIZE,
    height: GAME_BOARD_SIZE,
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 10,
    padding: 4,
    justifyContent: 'space-between',
    alignContent: 'space-between',
  },
  tile: {
    width: (GAME_BOARD_SIZE - 20) / 3,
    height: (GAME_BOARD_SIZE - 20) / 3,
    marginBottom: 2,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  emptyTile: {
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  imageTile: {
    backgroundColor: '#f8f9fa',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  imageContainer: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    borderRadius: 6,
    zIndex: 2,
  },
  pieceImage: {
    position: 'absolute',
  },
  tileBackground: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 6,
    zIndex: 1,
    opacity: 0.3,
  },
  tileNumber: {
    position: 'absolute',
    top: 4,
    left: 4,
    fontSize: 14,
    fontWeight: 'bold',
    color: 'white',
    backgroundColor: 'rgba(0,0,0,0.8)',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 8,
    minWidth: 20,
    textAlign: 'center',
    zIndex: 10,
  },
  winContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  winText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
  },
  bottomSection: {
    paddingVertical: 15,
    paddingHorizontal: 20,
  },
  imageSelector: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 15,
    gap: 8,
  },
  imageOption: {
    width: 40,
    height: 40,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
    overflow: 'hidden',
  },
  selectedImageOption: {
    borderColor: 'white',
    borderWidth: 2,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  instructions: {
    alignItems: 'center',
  },
  instructionText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
    marginBottom: 4,
  },
  goalText: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
  },
});