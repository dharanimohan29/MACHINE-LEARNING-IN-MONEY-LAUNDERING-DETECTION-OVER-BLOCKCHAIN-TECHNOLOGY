import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  Easing,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

const { width, height } = Dimensions.get('window');

const AdminLogin = () => {
  const router = useRouter();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(60)).current;
  const pulseScale = useRef(new Animated.Value(1)).current;
  const scanAnim = useRef(new Animated.Value(0)).current;

  const symbolAnims = useRef(
    Array.from({ length: 3 }, () => new Animated.Value(-width))
  ).current;

  const particleAnims = useRef(
    Array.from({ length: 8 }, () => ({
      x: new Animated.Value(Math.random() * width),
      y: new Animated.Value(Math.random() * height),
      opacity: new Animated.Value(Math.random() * 0.5 + 0.1),
    }))
  ).current;

  const baseData = [25, 50, 35, 75, 60, 90, 70];
  const [liveData, setLiveData] = useState(baseData);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1600,
        useNativeDriver: true,
      }),
      Animated.timing(slideUp, {
        toValue: 0,
        duration: 1600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseScale, {
          toValue: 1.08,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseScale, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),
      ])
    ).start();

    symbolAnims.forEach((anim, i) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, {
            toValue: width + 100,
            duration: 7000 + i * 1500,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: -width,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      ).start();
    });

    particleAnims.forEach(({ x, y, opacity }) => {
      Animated.loop(
        Animated.parallel([
          Animated.timing(x, {
            toValue: Math.random() * width,
            duration: 12000,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
          Animated.timing(y, {
            toValue: Math.random() * height,
            duration: 15000,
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

    const interval = setInterval(() => {
      setLiveData(prev =>
        prev.map(v => Math.max(10, Math.min(100, v + (Math.random() - 0.5) * 15)))
      );
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const getPath = () => {
    const step = (width - 60) / (liveData.length - 1);
    let path = `M0,${height / 5 - liveData[0] * 1.3}`;
    liveData.forEach((val, i) => {
      if (i > 0) path += ` L${i * step},${height / 5 - val * 1.3}`;
    });
    return path;
  };

  const handleLogin = () => {
    if (!email || !password) {
      Alert.alert('Access Denied', 'All fields are required.');
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      if (email.toLowerCase().trim() === 'admin@gmail.com' && password === '12345') {
        Animated.timing(scanAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }).start(() => {
          router.replace('/AdminDashboard');
        });
      } else {
        Alert.alert('Access Denied', 'Invalid credentials.');
        setIsLoading(false);
      }
    }, 1800);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      <LinearGradient
        colors={['#001f3f', '#002b22', '#0a0a0a']}
        style={styles.background}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          {particleAnims.map(({ x, y, opacity }, i) => (
            <Animated.View
              key={i}
              style={[
                styles.particle,
                { transform: [{ translateX: x }, { translateY: y }], opacity },
              ]}
            />
          ))}

          <Animated.View
            style={[
              styles.content,
              { opacity: fadeAnim, transform: [{ translateY: slideUp }] },
            ]}
          >
            <Text style={styles.title}>BANK ADMIN</Text>
            <Text style={styles.subtitle}>SECURE VAULT ACCESS</Text>

            <View style={styles.glassCard}>
              <Svg height={height / 5} width={width - 60}>
                <Path d={getPath()} stroke="#00ff41" strokeWidth="3" fill="none" />
                {liveData.map((val, i) => (
                  <Circle
                    key={i}
                    cx={i * ((width - 60) / (liveData.length - 1))}
                    cy={height / 5 - val * 1.3}
                    r="5"
                    fill="#00ff41"
                  />
                ))}
              </Svg>
              <Text style={styles.graphLabel}>ENCRYPTED CONNECTION ACTIVE</Text>
            </View>

            <View style={styles.formContainer}>
              <View style={[styles.inputWrapper, emailFocused && styles.inputFocused]}>
                <TextInput
                  style={styles.input}
                  placeholder="Email Address"
                  placeholderTextColor="#555"
                  value={email}
                  onChangeText={setEmail}
                  onFocus={() => setEmailFocused(true)}
                  onBlur={() => setEmailFocused(false)}
                />
              </View>

              <View style={[styles.inputWrapper, passwordFocused && styles.inputFocused]}>
                <TextInput
                  style={styles.input}
                  placeholder="Master Password"
                  placeholderTextColor="#555"
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setPasswordFocused(true)}
                  onBlur={() => setPasswordFocused(false)}
                />
              </View>

              <TouchableOpacity onPress={handleLogin} disabled={isLoading}>
                <Animated.View
                  style={[styles.loginButton, { transform: [{ scale: pulseScale }] }]}
                >
                  <Text style={styles.loginText}>
                    {isLoading ? 'SCANNING CREDENTIALS...' : 'GRANT ACCESS'}
                  </Text>
                </Animated.View>
              </TouchableOpacity>

              {/* 🔙 BACK BUTTON */}
              <TouchableOpacity
                onPress={() => router.back()}
                disabled={isLoading}
                style={{ marginTop: 25 }}
              >
                <Text style={styles.backText}>← Back to Role Selection</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  background: { flex: 1 },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 },
  particle: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00ff41',
  },
  title: {
    fontSize: 42,
    fontWeight: '900',
    color: '#00ff41',
    letterSpacing: 4,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#00ff88',
    letterSpacing: 3,
    marginBottom: 40,
  },
  glassCard: {
    width: width - 60,
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(0,255,65,0.3)',
    marginBottom: 40,
    alignItems: 'center',
  },
  graphLabel: {
    color: '#00ff88',
    marginTop: 16,
    fontSize: 14,
  },
  formContainer: { width: '100%', maxWidth: 380 },
  inputWrapper: {
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  inputFocused: { borderColor: '#00ff41' },
  input: {
    padding: 18,
    backgroundColor: 'rgba(255,255,255,0.06)',
    color: '#fff',
    borderRadius: 16,
  },
  loginButton: {
    backgroundColor: '#00ff41',
    paddingVertical: 20,
    borderRadius: 30,
    alignItems: 'center',
  },
  loginText: { color: '#000', fontSize: 18, fontWeight: '800' },
  backText: {
    color: '#00ff88',
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 1,
    opacity: 0.85,
  },
});

export default AdminLogin;
