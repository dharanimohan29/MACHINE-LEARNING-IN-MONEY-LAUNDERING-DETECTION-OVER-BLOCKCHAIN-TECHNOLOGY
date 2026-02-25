import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
const symbols = ['$', '€', '₹'];

const CustomerLogin = () => {
  const router = useRouter();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(50)).current;
  const pulseScale = useRef(new Animated.Value(1)).current;

  const symbolAnims = useRef(Array.from({ length: symbols.length }, () => new Animated.Value(-width))).current;
  const particleAnims = useRef(Array.from({ length: 7 }, () => ({
    x: new Animated.Value(Math.random() * width),
    y: new Animated.Value(Math.random() * height),
    opacity: new Animated.Value(Math.random() * 0.4 + 0.1),
  }))).current;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // For Android/iOS, you need to use your computer's IP address
  // For web, use localhost
  const API_BASE_URL = Platform.OS === 'web'
    ? 'http://localhost:2021/api'
    : 'http://10.74.195.137:2021/api';

  useEffect(() => {
    // Animations
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 1400, useNativeDriver: true }),
      Animated.timing(slideUp, { toValue: 0, duration: 1400, easing: Easing.out(Easing.ease), useNativeDriver: true }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseScale, { toValue: 1.06, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseScale, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ])
    ).start();

    symbolAnims.forEach((anim, i) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, { toValue: width + 100, duration: 6000 + i * 1500, easing: Easing.linear, useNativeDriver: true }),
          Animated.timing(anim, { toValue: -width, duration: 0, useNativeDriver: true }),
        ])
      ).start();
    });

    particleAnims.forEach(({ x, y }) => {
      Animated.loop(
        Animated.parallel([
          Animated.timing(x, { toValue: Math.random() * width, duration: 14000, easing: Easing.linear, useNativeDriver: true }),
          Animated.timing(y, { toValue: Math.random() * height, duration: 16000, easing: Easing.linear, useNativeDriver: true }),
        ])
      ).start();
    });

    // Auto-login if already logged in
    const checkLogin = async () => {
      try {
        const loggedIn = await AsyncStorage.getItem('isLoggedIn');
        if (loggedIn === 'true') {
          console.log('Auto-login detected, navigating to dashboard');
          router.replace('/CustomerDashboard');
        }
      } catch (e) {
        console.log('Storage error:', e);
      }
    };
    checkLogin();
  }, []);

  const liveData = [40, 60, 45, 80, 65, 95, 75];
  const getPath = () => {
    const step = (width - 80) / (liveData.length - 1);
    let path = `M30,${110 - liveData[0]}`;
    liveData.slice(1).forEach((val, i) => {
      path += ` L${30 + (i + 1) * step},${110 - val}`;
    });
    return path;
  };

const handleLogin = async () => {
  if (!email.trim() || !password) {
    Alert.alert('Missing Fields', 'Please enter email and password');
    return;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    Alert.alert('Invalid Email', 'Please enter a valid email address');
    return;
  }

  setIsLoading(true);

  try {
    const response = await axios.post(
      `${API_BASE_URL}/auth/login`,
      {
        email: email.trim().toLowerCase(),
        password: password,
      },
      { timeout: 10000 }
    );

    if (response.data && response.data.email) {
      const userData = response.data;
      const userEmail = userData.email;

      // ✅ SAVE LOGIN INFO (NO BALANCE HERE)
      await AsyncStorage.multiSet([
        ['isLoggedIn', 'true'],
        ['userEmail', userEmail],
        ['userData', JSON.stringify(userData)],
        ['userName', userData.username || 'User'],
        ['accountNumber', userData.accountNumber || ''],
        ['userId', userData.id ? userData.id.toString() : ''],
        ['userMobile', userData.mobile || ''],
      ]);

      // ✅ FETCH REAL BALANCE FROM DATABASE
      try {
        const balanceRes = await axios.get(
          `${API_BASE_URL}/balance/${userEmail}`,
          { timeout: 10000 }
        );

        if (balanceRes.data !== undefined) {
          await AsyncStorage.setItem(
            'userBalance',
            balanceRes.data.toString()
          );
        }
      } catch (e) {
        console.log('Balance fetch failed, using 0');
        await AsyncStorage.setItem('userBalance', '0');
      }

      Alert.alert(
        'Login Successful!',
        `Welcome ${userData.username || userData.email}`,
        [
          {
            text: 'Go to Dashboard',
            onPress: () => router.replace('/CustomerDashboard'),
          },
        ]
      );
    } else {
      Alert.alert('Login Failed', 'Invalid response from server');
    }
  } catch (error) {
    let errorMessage = 'Login failed. Please try again.';
    if (error.response?.status === 401) {
      errorMessage = 'Invalid email or password';
    }
    Alert.alert('Login Error', errorMessage);
  } finally {
    setIsLoading(false);
  }
};


  const handleDemoLogin = () => {
    setEmail('ravi@gmail.com');
    setPassword('12345');
    Alert.alert('Demo Credentials', 'Loaded: ravi@gmail.com / 12345\nClick Login to continue.');
  };

  const handleTestLogin = async () => {
    setEmail('ravi@gmail.com');
    setPassword('12345');
    Alert.alert('Test Credentials', 'Testing with your API data...');
    // Wait a moment then trigger login
    setTimeout(() => {
      handleLogin();
    }, 500);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#001f3f', '#002a22', '#0a0a0a']} style={styles.background}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
          style={{ flex: 1 }}
        >
          {particleAnims.map(({ x, y, opacity }, i) => (
            <Animated.View 
              key={i} 
              style={[styles.particle, { 
                transform: [{ translateX: x }, { translateY: y }], 
                opacity 
              }]} 
            />
          ))}

          {symbols.map((s, i) => (
            <Animated.Text 
              key={s} 
              style={[
                styles.flowingSymbol, { 
                  transform: [{ translateX: symbolAnims[i] }], 
                  top: 120 + i * 80 
                }
              ]}
            >
              {s}
            </Animated.Text>
          ))}

          <Animated.View 
            style={[
              styles.content, { 
                opacity: fadeAnim, 
                transform: [{ translateY: slideUp }] 
              }
            ]}
          >
            <Text style={styles.title}>CUSTOMER LOGIN</Text>
            <Text style={styles.subtitle}>Access Your Secure Account</Text>

            <View style={styles.glassCard}>
              <Svg height={110} width={width - 60}>
                <Path d={getPath()} stroke="#00ff41" strokeWidth={3} fill="none" />
                {liveData.map((val, i) => (
                  <Circle 
                    key={i} 
                    cx={30 + i * ((width - 80) / (liveData.length - 1))} 
                    cy={110 - val} 
                    r={5} 
                    fill="#00ff41" 
                  />
                ))}
              </Svg>
              <Text style={styles.graphLabel}>Encrypted Connection • Active</Text>
             
              <Text style={styles.statusText}>
                {Platform.OS === 'web' ? 'Web Mode' : 'Mobile Mode'}
              </Text>
            </View>

            <View style={styles.form}>
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="#888"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                editable={!isLoading}
              />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="#888"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="password"
                editable={!isLoading}
              />

              <TouchableOpacity 
                onPress={handleLogin} 
                disabled={isLoading}
                style={styles.buttonContainer}
              >
                <Animated.View 
                  style={[
                    styles.button, { 
                      transform: [{ scale: isLoading ? 1 : pulseScale }] 
                    }
                  ]}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color="#000" />
                  ) : (
                    <Text style={styles.buttonText}>LOGIN SECURELY</Text>
                  )}
                </Animated.View>
              </TouchableOpacity>

      

              <View style={styles.linkContainer}>
                <TouchableOpacity 
                  onPress={() => router.push('/CustomerRegister')}
                  disabled={isLoading}
                >
                  <Text style={styles.linkText}>Don't have an account? Register</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => router.push('/RoleSelection')}
                  disabled={isLoading}
                >
                  <Text style={styles.backText}>← Back to Role Selection</Text>
                </TouchableOpacity>
              </View>

             
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1 
  },
  background: { 
    flex: 1, 
    position: 'relative' 
  },
  content: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center', 
    padding: 30 
  },
  particle: { 
    position: 'absolute', 
    width: 5, 
    height: 5, 
    borderRadius: 3, 
    backgroundColor: '#00ff41', 
    shadowColor: '#00ff41', 
    shadowOpacity: 0.6, 
    shadowRadius: 8 
  },
  flowingSymbol: { 
    position: 'absolute', 
    fontSize: 48, 
    color: '#00ff41', 
    opacity: 0.3, 
    fontWeight: '900' 
  },
  title: { 
    fontSize: 38, 
    fontWeight: '900', 
    color: '#00ff41', 
    letterSpacing: 3, 
    marginBottom: 10, 
    textAlign: 'center',
    textShadowColor: 'rgba(0, 255, 65, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  subtitle: { 
    fontSize: 17, 
    color: '#00ffaa', 
    marginBottom: 40, 
    textAlign: 'center',
    fontWeight: '600'
  },
  glassCard: { 
    backgroundColor: 'rgba(0,255,65,0.08)', 
    borderRadius: 24, 
    padding: 24, 
    width: width - 60, 
    alignItems: 'center', 
    borderWidth: 1, 
    borderColor: 'rgba(0,255,65,0.3)', 
    marginBottom: 50,
    shadowColor: '#00ff41',
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 10,
  },
  graphLabel: { 
    color: '#00ff88', 
    marginTop: 16, 
    fontSize: 15, 
    fontWeight: '600' 
  },
  serverInfo: {
    color: '#00ccff',
    fontSize: 12,
    marginTop: 8,
    fontWeight: '500'
  },
  statusText: {
    color: '#888',
    fontSize: 11,
    marginTop: 4,
    fontStyle: 'italic'
  },
  form: { 
    width: '100%', 
    maxWidth: 380 
  },
  input: { 
    backgroundColor: 'rgba(255,255,255,0.08)', 
    color: '#fff', 
    padding: 18, 
    borderRadius: 16, 
    marginBottom: 20, 
    fontSize: 16, 
    borderWidth: 1, 
    borderColor: 'rgba(0,255,65,0.5)',
    borderLeftWidth: 4,
    borderLeftColor: '#00ff41'
  },
  buttonContainer: {
    marginVertical: 20,
  },
  button: { 
    backgroundColor: '#00ff41', 
    paddingVertical: 20, 
    borderRadius: 30, 
    alignItems: 'center',
    shadowColor: '#00ff41', 
    shadowOpacity: 1, 
    shadowRadius: 20, 
    elevation: 15,
    borderWidth: 2,
    borderColor: '#00ff88'
  },
  buttonText: { 
    color: '#000', 
    fontSize: 18, 
    fontWeight: '800', 
    letterSpacing: 1 
  },
  testButtons: {
    marginVertical: 10,
    gap: 10,
  },
  testButton: {
    backgroundColor: 'rgba(255, 153, 0, 0.2)',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ff9900',
  },
  testButtonText: {
    color: '#ff9900',
    fontSize: 14,
    fontWeight: '600',
  },
  linkContainer: {
    marginTop: 20,
    alignItems: 'center',
    gap: 15,
  },
  linkText: { 
    color: '#00ccff', 
    textAlign: 'center', 
    fontSize: 16,
    textDecorationLine: 'underline'
  },
  backText: { 
    color: '#00ff88', 
    textAlign: 'center', 
    fontSize: 14 
  },
  debugInfo: {
    color: '#666',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 20,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
});

export default CustomerLogin;