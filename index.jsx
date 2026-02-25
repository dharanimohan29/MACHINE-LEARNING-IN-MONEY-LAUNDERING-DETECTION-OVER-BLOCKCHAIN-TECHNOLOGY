import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  Dimensions,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import Svg, { Path, Circle } from 'react-native-svg';

const { width, height } = Dimensions.get('window');
const router = useRouter();

const Index = () => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(80)).current;
  const pulseScale = useRef(new Animated.Value(1)).current;

  // Flowing currency symbols
  const symbolAnims = useRef(Array.from({ length: 4 }, () => new Animated.Value(-width))).current;

  // Background particles (more subtle on mobile)
  const particleAnims = useRef(Array.from({ length: 10 }, () => ({
    x: new Animated.Value(Math.random() * width),
    y: new Animated.Value(Math.random() * height),
    opacity: new Animated.Value(Math.random() * 0.4 + 0.1),
  }))).current;

  // Live graph data
  const baseData = [35, 55, 40, 75, 60, 90, 70];
  const [liveData, setLiveData] = React.useState(baseData);

  useEffect(() => {
    // Smooth entrance
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
      Animated.timing(slideUp, { toValue: 0, duration: 1500, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();

    // Pulsing CTA
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseScale, { toValue: 1.08, duration: 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulseScale, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ])
    ).start();

    // Flowing symbols
    symbolAnims.forEach((anim, i) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, {
            toValue: width + 100,
            duration: 7000 + i * 1000,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
          Animated.timing(anim, { toValue: -width, duration: 0, useNativeDriver: true }),
        ])
      ).start();
    });

    // Gentle floating particles
    particleAnims.forEach(({ x, y, opacity }) => {
      Animated.loop(
        Animated.parallel([
          Animated.timing(x, { toValue: Math.random() * width, duration: 12000 + Math.random() * 8000, easing: Easing.linear, useNativeDriver: true }),
          Animated.timing(y, { toValue: Math.random() * height, duration: 15000 + Math.random() * 10000, easing: Easing.linear, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: Math.random() * 0.5 + 0.2, duration: 4000, useNativeDriver: true }),
        ])
      ).start();
    });

    // Live data simulation
    const interval = setInterval(() => {
      setLiveData(prev =>
        prev.map(val => Math.max(20, Math.min(100, val + (Math.random() - 0.5) * 12)))
      );
    }, 2200);

    return () => clearInterval(interval);
  }, []);

  // Fixed SVG path calculation for mobile
  const getPath = () => {
    const graphHeight = 120;
    const paddingX = 30;
    const usableWidth = width - 80 - paddingX * 2;
    const step = usableWidth / (liveData.length - 1);
    let path = `M${paddingX},${graphHeight - liveData[0] * 1.1}`;
    liveData.forEach((val, i) => {
      if (i > 0) {
        path += ` L${paddingX + i * step},${graphHeight - val * 1.1}`;
      }
    });
    return path;
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#001f3f', '#002a22', '#0a0a0a']} style={styles.background}>

        {/* Background Particles */}
        {particleAnims.map(({ x, y, opacity }, i) => (
          <Animated.View
            key={i}
            style={[styles.particle, { transform: [{ translateX: x }, { translateY: y }], opacity }]}
          />
        ))}

        {/* Flowing Currency Symbols */}
        {['$', '€', '₹', '£', '¥'].map((symbol, i) => (
          <Animated.Text
            key={symbol}
            style={[
              styles.flowingSymbol,
              {
                transform: [{ translateX: symbolAnims[i % 4] }],
                top: height * 0.15 + i * 70,
                fontSize: i < 3 ? 48 : 42,
              },
            ]}
          >
            {symbol}
          </Animated.Text>
        ))}

        <Animated.View style={[styles.hero, { opacity: fadeAnim, transform: [{ translateY: slideUp }] }]}>
          <Text style={styles.title}>MoneyGuard</Text>
          <Text style={styles.tagline}>Real-Time Illicit Flow Detection</Text>
          <Text style={styles.subtitle}>Advanced AML Monitoring System</Text>

          {/* Live Graph Card - Mobile Optimized */}
          <View style={styles.glassCard}>
            <Svg height={140} width={width - 60}>
              <Path d={getPath()} stroke="#00ff41" strokeWidth={3} fill="none" />
              {liveData.map((val, i) => {
                const paddingX = 30;
                const usableWidth = width - 80 - paddingX * 2;
                const step = usableWidth / (liveData.length - 1);
                return (
                  <Circle
                    key={i}
                    cx={paddingX + i * step}
                    cy={120 - val * 1.1}
                    r={5}
                    fill="#00ff41"
                    opacity={0.9}
                  />
                );
              })}
            </Svg>
            <Text style={styles.graphLabel}>Live Global Transaction Volume</Text>
          </View>

          {/* Large Touch-Friendly CTA */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push('/RoleSelection')}
            style={styles.ctaTouchable}
          >
            <Animated.View style={[styles.cta, { transform: [{ scale: pulseScale }] }]}>
              <Text style={styles.ctaText}>Enter System</Text>
            </Animated.View>
          </TouchableOpacity>

          <Text style={styles.footerHint}>
            Select your access level: Customer or Bank Admin
          </Text>
        </Animated.View>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  background: { flex: 1, position: 'relative' },
  hero: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingVertical: 40,
  },
  particle: {
    position: 'absolute',
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#00ff41',
    shadowColor: '#00ff41',
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 3,
  },
  flowingSymbol: {
    position: 'absolute',
    color: '#00ff41',
    opacity: 0.3,
    fontWeight: '900',
  },
  title: {
    fontSize: width > 400 ? 48 : 40,
    fontWeight: '900',
    color: '#00ff41',
    textAlign: 'center',
    letterSpacing: 3,
    marginBottom: 12,
    textShadowColor: '#00ff41',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  tagline: {
    fontSize: width > 400 ? 22 : 20,
    color: '#00ffaa',
    textAlign: 'center',
    fontWeight: '700',
    marginBottom: 8,
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 16,
    color: '#aaa',
    textAlign: 'center',
    marginBottom: 50,
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  glassCard: {
    backgroundColor: 'rgba(0, 255, 65, 0.08)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 65, 0.25)',
    padding: 24,
    width: width - 60,
    alignItems: 'center',
    marginBottom: 50,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 12,
  },
  graphLabel: {
    color: '#00ff88',
    marginTop: 16,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  ctaTouchable: {
    marginBottom: 30,
  },
  cta: {
    backgroundColor: '#00ff41',
    paddingVertical: 20,
    paddingHorizontal: 50,
    borderRadius: 40,
    minWidth: 220,
    alignItems: 'center',
    shadowColor: '#00ff41',
    shadowOpacity: 0.9,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 0 },
    elevation: 15,
  },
  ctaText: {
    color: '#000',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 1,
  },
  footerHint: {
    position: 'absolute',
    bottom: 60,
    color: '#666',
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 40,
    fontStyle: 'italic',
  },
});

export default Index;