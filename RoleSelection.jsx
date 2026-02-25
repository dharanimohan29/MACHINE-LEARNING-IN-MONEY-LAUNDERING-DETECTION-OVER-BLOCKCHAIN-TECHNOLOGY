// app/RoleSelection.js
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

const { width, height } = Dimensions.get('window'); // ← This must be defined at top level

const symbols = ['$', '€', '£', '¥', '₿'];

const RoleSelection = () => {
  const router = useRouter();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(60)).current;

  // Fixed: Now uses defined 'height'
  const symbolAnims = useRef(
    Array.from({ length: symbols.length }, () => new Animated.Value(-width))
  ).current;

  const particleAnims = useRef(
    Array.from({ length: 8 }, () => ({
      x: new Animated.Value(Math.random() * width),
      y: new Animated.Value(Math.random() * height), // ← Now safe
      opacity: new Animated.Value(Math.random() * 0.5 + 0.2),
    }))
  ).current;

  const baseData = [30, 55, 40, 75, 60, 90, 70];
  const [liveData, setLiveData] = React.useState(baseData);

  const customerScale = useRef(new Animated.Value(1)).current;
  const adminScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 1400, useNativeDriver: true }),
      Animated.timing(slideUp, {
        toValue: 0,
        duration: 1400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    // Flowing symbols
    symbolAnims.forEach((anim, i) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, {
            toValue: width + 100,
            duration: 8000 + i * 1200,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
          Animated.timing(anim, { toValue: -width, duration: 0, useNativeDriver: true }),
        ])
      ).start();
    });

    // Background particles
    particleAnims.forEach(({ x, y, opacity }) => {
      Animated.loop(
        Animated.parallel([
          Animated.timing(x, {
            toValue: Math.random() * width,
            duration: 15000,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
          Animated.timing(y, {
            toValue: Math.random() * height,
            duration: 18000,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: Math.random() * 0.6 + 0.2,
            duration: 4000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    });

    // Live graph update
    const interval = setInterval(() => {
      setLiveData((prev) =>
        prev.map((v) => Math.max(20, Math.min(100, v + (Math.random() - 0.5) * 15)))
      );
    }, 2200);

    return () => clearInterval(interval);
  }, []);

  const getPath = () => {
    const step = (width - 80) / (liveData.length - 1);
    let path = `M 20 ${100 - liveData[0] * 0.8}`;
    liveData.slice(1).forEach((val, i) => {
      path += ` L ${20 + (i + 1) * step} ${100 - val * 0.8}`;
    });
    return path;
  };

  const handlePressIn = (scale) =>
    Animated.spring(scale, { toValue: 0.95, friction: 8, useNativeDriver: true }).start();

  const handlePressOut = (scale) =>
    Animated.spring(scale, { toValue: 1, friction: 8, useNativeDriver: true }).start();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#001f3f', '#002b1f', '#0a0a0a']} style={styles.background}>
        {/* Background Particles */}
        {particleAnims.map(({ x, y, opacity }, i) => (
          <Animated.View
            key={i}
            style={[
              styles.particle,
              { transform: [{ translateX: x }, { translateY: y }], opacity },
            ]}
          />
        ))}

        {/* Flowing Currency Symbols */}
        {symbols.map((symbol, i) => (
          <Animated.Text
            key={symbol}
            style={[
              styles.flowingSymbol,
              {
                transform: [{ translateX: symbolAnims[i] }],
                top: 80 + i * 80,
                fontSize: i === 4 ? 45 : 55,
              },
            ]}
          >
            {symbol}
          </Animated.Text>
        ))}

        <Animated.View
          style={[
            styles.content,
            { opacity: fadeAnim, transform: [{ translateY: slideUp }] },
          ]}
        >
          <View style={styles.container}>
  <Text style={styles.mainTitle}>GLOBAL FINANCE</Text>
</View>

          <Text style={styles.subtitle}>Select Your Access Level</Text>

          {/* Live Graph */}
          <View style={styles.graphCard}>
            <Svg height={100} width={width - 60}>
              <Path d={getPath()} stroke="#00ff41" strokeWidth={3} fill="none" />
              {liveData.map((val, i) => (
                <Circle
                  key={i}
                  cx={20 + i * ((width - 80) / (liveData.length - 1))}
                  cy={100 - val * 0.8}
                  r={4}
                  fill="#00ff41"
                />
              ))}
            </Svg>
            <Text style={styles.graphLabel}>Network Activity • Live</Text>
          </View>

          {/* Role Cards */}
          <View style={styles.cardsContainer}>
            {/* Customer Card – Always goes to Login */}
            <TouchableOpacity
              activeOpacity={1}
              onPressIn={() => handlePressIn(customerScale)}
              onPressOut={() => handlePressOut(customerScale)}
              onPress={async () => {
                // Optional: Clear any previous login state (useful during development)
                // Remove these lines in production if you want persistent login
                // await AsyncStorage.multiRemove(['isLoggedIn', 'userEmail']);

                // Force navigation to CustomerLogin – no skipping!
                router.push('/CustomerLogin');
              }}
            >
              <Animated.View
                style={[
                  styles.roleCard,
                  styles.customerCard,
                  { transform: [{ scale: customerScale }] },
                ]}
              >
                <Text style={styles.cardIcon}>👤</Text>
                <Text style={styles.cardTitle}>CUSTOMER</Text>               
              </Animated.View>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={1}
              onPressIn={() => handlePressIn(adminScale)}
              onPressOut={() => handlePressOut(adminScale)}
              onPress={() => router.push('/AdminLogin')}
            >
              <Animated.View
                style={[
                  styles.roleCard,
                  styles.adminCard,
                  { transform: [{ scale: adminScale }] },
                ]}
              >
                <Text style={styles.cardIcon}>🔐</Text>
                <Text style={styles.cardTitle}>BANK ADMIN</Text>
              </Animated.View>
            </TouchableOpacity>
          </View>

          <Text style={styles.footerText}>Secure • Encrypted • Real-Time</Text>
        </Animated.View>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  background: { flex: 1, position: 'relative' },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  particle: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00ff41',
    shadowColor: '#00ff41',
    shadowOpacity: 0.7,
    shadowRadius: 12,
  },
  flowingSymbol: {
    position: 'absolute',
    color: '#00ff41',
    opacity: 0.3,
    fontWeight: '900',
  },
  mainTitle: {
    fontSize: 44,
    fontWeight: '900',
    color: '#00ff41',
    letterSpacing: 6,
    textShadowColor: '#00ff41',
    textShadowRadius: 15,
    marginBottom: 10,
   
  },
  subtitle: {
    fontSize: 18,
    color: '#00ffaa',
    marginBottom: 30,
    letterSpacing: 2,
    fontWeight: '600',
  },
  container: {
  flex: 1,
  justifyContent: 'center', // vertical center
  alignItems: 'center',     // horizontal center
},

mainTitle: {
  fontSize: 44,
  fontWeight: '900',
  color: '#00ff41',
  letterSpacing: 6,
  textShadowColor: '#00ff41',
  textShadowRadius: 15,
  marginBottom: 10,
  textAlign: 'center',      // text center
},

  graphCard: {
    backgroundColor: 'rgba(0, 255, 65, 0.08)',
    borderRadius: 20,
    padding: 20,
    width: width - 60,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 65, 0.3)',
    marginBottom: 40,
  },
  graphLabel: {
    color: '#00ff88',
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
  },
  cardsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    paddingHorizontal: 10,
    marginBottom: 40,
  },
  roleCard: {
    width: width * 0.42,
    height: 240,
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    shadowColor: '#000',
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 15,
  },
  customerCard: {
    backgroundColor: 'rgba(0, 180, 255, 0.15)',
    borderColor: '#00b4ff',
  },
  adminCard: {
    backgroundColor: 'rgba(0, 255, 100, 0.15)',
    borderColor: '#00ff41',
  },
  cardIcon: { fontSize: 70, marginBottom: 20 },
  cardTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
    letterSpacing: 1,
  },
  cardDesc: {
    fontSize: 14,
    color: '#aaa',
    textAlign: 'center',
    lineHeight: 20,
  },
  footerText: {
    position: 'absolute',
    bottom: 40,
    color: '#00ff41',
    fontSize: 12,
    opacity: 0.6,
    letterSpacing: 2,
  },
});

export default RoleSelection;