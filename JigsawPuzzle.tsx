import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Image,
  PanResponder,
  Animated,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';

const { width, height } = Dimensions.get('window');
const PUZZLE_SIZE = width - 40;
const GRID_SIZE = 3; // 3x3 puzzle
const PIECE_SIZE = PUZZLE_SIZE / GRID_SIZE;

interface PuzzlePiece {
  id: number;
  correctX: number;
  correctY: number;
  currentX: number;
  currentY: number;
  isPlaced: boolean;
  imageSection: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  shape: string;
}

interface JigsawPuzzleProps {
  onBack?: () => void;
}

const puzzleImages = [
  'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?w=400&h=400&fit=crop',
];

export default function JigsawPuzzle({ onBack }: JigsawPuzzleProps = {}) {
  const [pieces, setPieces] = useState<PuzzlePiece[]>([]);
  const [selectedImage, setSelectedImage] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [moves, setMoves] = useState(0);
  const [time, setTime] = useState(0);
  const [gameStarted, setGameStarted] = useState(false);
  const [draggedPiece, setDraggedPiece] = useState<number | null>(null);

  const panResponders = useRef<{ [key: number]: any }>({});
  const pieceAnimations = useRef<{ [key: number]: Animated.ValueXY }>({});

  useEffect(() => {
    initializePuzzle();
  }, [selectedImage]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (gameStarted && !isCompleted) {
      interval = setInterval(() => {
        setTime(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [gameStarted, isCompleted]);

  const generatePieceShape = (row: number, col: number): string => {
    const size = PIECE_SIZE;
    const tabSize = size * 0.15;
    
    // Simple rectangular pieces with slight curves for now
    // In a real jigsaw, each piece would have unique tab/blank combinations
    let path = `M 0 0`;
    
    // Top edge
    if (row === 0) {
      path += ` L ${size} 0`;
    } else {
      const hasTab = Math.random() > 0.5;
      if (hasTab) {
        path += ` L ${size/2 - tabSize} 0 Q ${size/2} ${-tabSize} ${size/2 + tabSize} 0 L ${size} 0`;
      } else {
        path += ` L ${size/2 - tabSize} 0 Q ${size/2} ${tabSize} ${size/2 + tabSize} 0 L ${size} 0`;
      }
    }
    
    // Right edge
    if (col === GRID_SIZE - 1) {
      path += ` L ${size} ${size}`;
    } else {
      const hasTab = Math.random() > 0.5;
      if (hasTab) {
        path += ` L ${size} ${size/2 - tabSize} Q ${size + tabSize} ${size/2} ${size} ${size/2 + tabSize} L ${size} ${size}`;
      } else {
        path += ` L ${size} ${size/2 - tabSize} Q ${size - tabSize} ${size/2} ${size} ${size/2 + tabSize} L ${size} ${size}`;
      }
    }
    
    // Bottom edge
    if (row === GRID_SIZE - 1) {
      path += ` L 0 ${size}`;
    } else {
      const hasTab = Math.random() > 0.5;
      if (hasTab) {
        path += ` L ${size/2 + tabSize} ${size} Q ${size/2} ${size + tabSize} ${size/2 - tabSize} ${size} L 0 ${size}`;
      } else {
        path += ` L ${size/2 + tabSize} ${size} Q ${size/2} ${size - tabSize} ${size/2 - tabSize} ${size} L 0 ${size}`;
      }
    }
    
    // Left edge
    if (col === 0) {
      path += ` L 0 0`;
    } else {
      const hasTab = Math.random() > 0.5;
      if (hasTab) {
        path += ` L 0 ${size/2 + tabSize} Q ${-tabSize} ${size/2} 0 ${size/2 - tabSize} L 0 0`;
      } else {
        path += ` L 0 ${size/2 + tabSize} Q ${tabSize} ${size/2} 0 ${size/2 - tabSize} L 0 0`;
      }
    }
    
    path += ` Z`;
    return path;
  };

  const createPanResponder = (pieceId: number) => {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      
      onPanResponderGrant: (evt, gestureState) => {
        console.log('Pan responder grant for piece:', pieceId);
        setGameStarted(true);
        setDraggedPiece(pieceId);
        
        const animation = pieceAnimations.current[pieceId];
        if (animation) {
          animation.setOffset({
            x: animation.x._value,
            y: animation.y._value,
          });
          animation.setValue({ x: 0, y: 0 });
        }
      },
      
      onPanResponderMove: (evt, gestureState) => {
        const animation = pieceAnimations.current[pieceId];
        if (animation) {
          animation.setValue({
            x: gestureState.dx,
            y: gestureState.dy,
          });
        }
      },
      
      onPanResponderRelease: (evt, gestureState) => {
        console.log('Pan responder release for piece:', pieceId);
        const animation = pieceAnimations.current[pieceId];
        if (animation) {
          animation.flattenOffset();
          
          const currentX = animation.x._value;
          const currentY = animation.y._value;
          
          // Find the piece data
          const piece = pieces.find(p => p.id === pieceId);
          if (piece) {
            const distanceX = Math.abs(currentX - piece.correctX);
            const distanceY = Math.abs(currentY - piece.correctY);
            
            if (distanceX < 40 && distanceY < 40 && !piece.isPlaced) {
              // Snap to correct position
              Animated.spring(animation, {
                toValue: { x: piece.correctX, y: piece.correctY },
                useNativeDriver: false,
              }).start();
              
              setPieces(prevPieces => 
                prevPieces.map(p => 
                  p.id === pieceId 
                    ? { ...p, isPlaced: true, currentX: piece.correctX, currentY: piece.correctY }
                    : p
                )
              );
              
              setMoves(prev => prev + 1);
              checkCompletion(pieceId);
            }
          }
        }
        
        setDraggedPiece(null);
      },
    });
  };

  const initializePuzzle = () => {
    const newPieces: PuzzlePiece[] = [];
    
    // Clear existing responders and animations
    panResponders.current = {};
    pieceAnimations.current = {};
    
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        const id = row * GRID_SIZE + col;
        const correctX = col * PIECE_SIZE + 20;
        const correctY = row * PIECE_SIZE + 200;
        
        // Scatter pieces randomly on the bottom half
        const randomX = Math.random() * (width - PIECE_SIZE - 40) + 20;
        const randomY = Math.random() * 150 + height - 300;
        
        const piece: PuzzlePiece = {
          id,
          correctX,
          correctY,
          currentX: randomX,
          currentY: randomY,
          isPlaced: false,
          imageSection: {
            x: col * (400 / GRID_SIZE),
            y: row * (400 / GRID_SIZE),
            width: 400 / GRID_SIZE,
            height: 400 / GRID_SIZE,
          },
          shape: generatePieceShape(row, col),
        };
        
        newPieces.push(piece);
        
        // Initialize animation values
        pieceAnimations.current[id] = new Animated.ValueXY({
          x: randomX,
          y: randomY,
        });
        
        // Create pan responder
        panResponders.current[id] = createPanResponder(id);
      }
    }
    
    setPieces(newPieces);
    setIsCompleted(false);
    setMoves(0);
    setTime(0);
    setGameStarted(false);
    
    console.log('Puzzle initialized with', newPieces.length, 'pieces');
  };

  const checkCompletion = (lastPlacedId: number) => {
    setTimeout(() => {
      setPieces(currentPieces => {
        const updatedPieces = currentPieces.map(p => 
          p.id === lastPlacedId ? { ...p, isPlaced: true } : p
        );
        
        const allPlaced = updatedPieces.every(piece => piece.isPlaced);
        if (allPlaced) {
          setIsCompleted(true);
          Alert.alert(
            '🎉 Puzzle Complete!',
            `Congratulations! You completed the puzzle in ${moves + 1} moves and ${Math.floor(time / 60)}:${(time % 60).toString().padStart(2, '0')}!`,
            [{ text: 'New Puzzle', onPress: () => setSelectedImage((prev) => (prev + 1) % puzzleImages.length) }]
          );
        }
        
        return updatedPieces;
      });
    }, 100);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const renderPuzzleBoard = () => (
    <View style={styles.puzzleBoard}>
      <Image
        source={{ uri: puzzleImages[selectedImage] }}
        style={styles.referenceImage}
        resizeMode="cover"
      />
      <View style={styles.puzzleGrid}>
        {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, index) => (
          <View key={index} style={styles.gridSlot} />
        ))}
      </View>
    </View>
  );

  const handlePiecePress = (piece: PuzzlePiece) => {
    console.log('Piece pressed:', piece.id);
    setGameStarted(true);
    setMoves(prev => prev + 1);
  };

  const renderPuzzlePiece = (piece: PuzzlePiece) => {
    const animation = pieceAnimations.current[piece.id];
    
    if (!animation) {
      console.log('Missing animation for piece:', piece.id);
      return null;
    }

    return (
      <Animated.View
        key={piece.id}
        style={[
          styles.puzzlePiece,
          {
            transform: animation.getTranslateTransform(),
            zIndex: draggedPiece === piece.id ? 1000 : piece.isPlaced ? 100 : 1,
            opacity: piece.isPlaced ? 1 : 0.9,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.pieceContainer}
          onPress={() => handlePiecePress(piece)}
          activeOpacity={0.8}
          onPressIn={() => console.log('Press in:', piece.id)}
          onPressOut={() => console.log('Press out:', piece.id)}
        >
          <View style={styles.pieceInner}>
            <Image
              source={{ uri: puzzleImages[selectedImage] }}
              style={[
                styles.pieceImage,
                {
                  transform: [
                    { translateX: -piece.imageSection.x },
                    { translateY: -piece.imageSection.y },
                  ],
                },
              ]}
              resizeMode="cover"
            />
          </View>
          <Text style={styles.debugText}>{piece.id}</Text>
        </TouchableOpacity>
      </Animated.View>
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
        <Text style={styles.title}>Jigsaw Puzzle</Text>
        <TouchableOpacity onPress={initializePuzzle} style={styles.shuffleButton}>
          <Ionicons name="shuffle" size={24} color="white" />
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

      {renderPuzzleBoard()}

      <View style={styles.gameArea}>
        {pieces.map(piece => renderPuzzlePiece(piece))}
      </View>

      <View style={styles.imageSelector}>
        {puzzleImages.map((_, index) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.imageOption,
              selectedImage === index && styles.selectedImageOption
            ]}
            onPress={() => setSelectedImage(index)}
          >
            <Image source={{ uri: puzzleImages[index] }} style={styles.thumbnailImage} />
          </TouchableOpacity>
        ))}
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
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  statCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 15,
    padding: 10,
    minWidth: 70,
  },
  statText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 3,
  },
  statLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  puzzleBoard: {
    alignSelf: 'center',
    marginBottom: 20,
  },
  referenceImage: {
    width: PUZZLE_SIZE,
    height: PUZZLE_SIZE,
    borderRadius: 10,
    marginBottom: 10,
    opacity: 0.3,
  },
  puzzleGrid: {
    position: 'absolute',
    top: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: PUZZLE_SIZE,
    height: PUZZLE_SIZE,
  },
  gridSlot: {
    width: PIECE_SIZE,
    height: PIECE_SIZE,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  gameArea: {
    flex: 1,
    position: 'relative',
  },
  puzzlePiece: {
    position: 'absolute',
    width: PIECE_SIZE,
    height: PIECE_SIZE,
  },
  pieceContainer: {
    width: PIECE_SIZE,
    height: PIECE_SIZE,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.8)',
    backgroundColor: 'white',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  pieceInner: {
    width: PIECE_SIZE,
    height: PIECE_SIZE,
    overflow: 'hidden',
  },
  debugText: {
    position: 'absolute',
    top: 5,
    left: 5,
    color: 'red',
    fontSize: 16,
    fontWeight: 'bold',
    backgroundColor: 'rgba(255,255,255,0.8)',
    paddingHorizontal: 4,
    borderRadius: 4,
  },
  pieceImage: {
    width: 400,
    height: 400,
  },
  imageSelector: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 10,
  },
  imageOption: {
    width: 50,
    height: 50,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
    overflow: 'hidden',
  },
  selectedImageOption: {
    borderColor: 'white',
    borderWidth: 3,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
});