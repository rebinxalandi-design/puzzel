import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, Alert, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');
const GRID_SIZE = 3;
const TILE_SIZE = (width - 80) / GRID_SIZE;

interface PuzzleGameProps {
  onBack?: () => void;
}

export default function PuzzleGame({ onBack }: PuzzleGameProps = {}) {
  const [tiles, setTiles] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [isWon, setIsWon] = useState(false);
  const [time, setTime] = useState(0);
  const [gameStarted, setGameStarted] = useState(false);

  useEffect(() => {
    initializeGame();
  }, []);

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
      const validMoves = getValidMoves(emptyIndex, shuffled);
      if (validMoves.length > 0) {
        const randomMove = validMoves[Math.floor(Math.random() * validMoves.length)];
        [shuffled[emptyIndex], shuffled[randomMove]] = [shuffled[randomMove], shuffled[emptyIndex]];
      }
    }
    return shuffled;
  };

  const getValidMoves = (emptyIndex: number, currentTiles: number[]): number[] => {
    const validMoves: number[] = [];
    const row = Math.floor(emptyIndex / GRID_SIZE);
    const col = emptyIndex % GRID_SIZE;

    // Up
    if (row > 0) validMoves.push((row - 1) * GRID_SIZE + col);
    // Down
    if (row < GRID_SIZE - 1) validMoves.push((row + 1) * GRID_SIZE + col);
    // Left
    if (col > 0) validMoves.push(row * GRID_SIZE + (col - 1));
    // Right
    if (col < GRID_SIZE - 1) validMoves.push(row * GRID_SIZE + (col + 1));

    return validMoves;
  };

  const handleTilePress = (index: number) => {
    if (isWon) return;
    
    if (!gameStarted) setGameStarted(true);

    const emptyIndex = tiles.indexOf(0);
    const validMoves = getValidMoves(emptyIndex, tiles);

    if (validMoves.includes(index)) {
      const newTiles = [...tiles];
      [newTiles[emptyIndex], newTiles[index]] = [newTiles[index], newTiles[emptyIndex]];
      
      setTiles(newTiles);
      setMoves(prev => prev + 1);

      // Check win condition
      const winCondition = Array.from({ length: GRID_SIZE * GRID_SIZE - 1 }, (_, i) => i + 1);
      winCondition.push(0);
      
      if (JSON.stringify(newTiles) === JSON.stringify(winCondition)) {
        setIsWon(true);
        celebrateWin();
      }
    }
  };

  const celebrateWin = () => {
    Alert.alert(
      '🎉 Congratulations!',
      `You solved the puzzle in ${moves} moves and ${Math.floor(time / 60)}:${(time % 60).toString().padStart(2, '0')}!`,
      [{ text: 'Play Again', onPress: initializeGame }]
    );
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getTileColor = (value: number) => {
    if (value === 0) return 'transparent';
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
      '#DDA0DD', '#98D8E8', '#F7DC6F', '#BB8FCE', '#85C1E9'
    ];
    return colors[value % colors.length];
  };

  const renderTile = (value: number, index: number) => {
    if (value === 0) {
      return <View key={index} style={[styles.tile, styles.emptyTile]} />;
    }

    return (
      <View key={index} style={styles.tile}>
        <TouchableOpacity
          style={[styles.tileButton, { backgroundColor: getTileColor(value) }]}
          onPress={() => handleTilePress(index)}
          activeOpacity={0.8}
        >
          <Text style={styles.tileText}>{value}</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <LinearGradient
      colors={['#667eea', '#764ba2', '#f093fb']}
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <View style={styles.header}>
        {onBack && (
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
        )}
        <Text style={styles.title}>Sliding Puzzle</Text>
        <TouchableOpacity onPress={initializeGame} style={styles.shuffleButton}>
          <Ionicons name="shuffle" size={24} color="white" />
        </TouchableOpacity>
      </View>

      <View style={styles.statsContainer}>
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

      <View style={styles.gameBoard}>
        {tiles.map((value, index) => renderTile(value, index))}
      </View>

      {isWon && (
        <View style={styles.winContainer}>
          <Text style={styles.winText}>🎉 Puzzle Solved! 🎉</Text>
          <TouchableOpacity style={styles.playAgainButton} onPress={initializeGame}>
            <Text style={styles.playAgainText}>Play Again</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.instructionsContainer}>
        <Text style={styles.instructionsText}>
          Tap tiles next to the empty space to slide them
        </Text>
        <Text style={styles.goalText}>
          Goal: Arrange numbers 1-8 in order with empty space at bottom right
        </Text>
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
    paddingVertical: 20,
  },
  backButton: {
    padding: 10,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  title: {
    fontSize: 24,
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
    paddingHorizontal: 40,
    marginBottom: 30,
  },
  statCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 15,
    padding: 15,
    minWidth: 80,
  },
  statText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 5,
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  gameBoard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignSelf: 'center',
    width: GRID_SIZE * TILE_SIZE + (GRID_SIZE - 1) * 5,
    marginBottom: 30,
  },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    margin: 2.5,
  },
  emptyTile: {
    backgroundColor: 'transparent',
  },
  tileButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  tileText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  winContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  winText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 15,
  },
  playAgainButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
  },
  playAgainText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  instructionsContainer: {
    paddingHorizontal: 30,
    alignItems: 'center',
  },
  instructionsText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    marginBottom: 5,
  },
  goalText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
    textAlign: 'center',
  },
});