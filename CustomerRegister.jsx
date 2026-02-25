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
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

const { width, height } = Dimensions.get('window');
const router = useRouter();

const CustomerRegister = () => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(50)).current;
  const pulseScale = useRef(new Animated.Value(1)).current;

  const symbolAnims = useRef(Array.from({ length: 4 }, () => new Animated.Value(-width))).current;
  const particleAnims = useRef(Array.from({ length: 8 }, () => ({
    x: new Animated.Value(Math.random() * width),
    y: new Animated.Value(Math.random() * height),
    opacity: new Animated.Value(Math.random() * 0.4 + 0.1),
  }))).current;

  const liveData = [30, 50, 40, 70, 55, 85, 65];

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 1400, useNativeDriver: true }),
      Animated.timing(slideUp, { toValue: 0, duration: 1400, easing: Easing.out(Easing.ease), useNativeDriver: true }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseScale, { toValue: 1.06, duration: 1200, useNativeDriver: true }),
        Animated.timing(pulseScale, { toValue: 1, duration: 1200, useNativeDriver: true }),
      ])
    ).start();

    symbolAnims.forEach((anim, i) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, { toValue: width + 100, duration: 8000 + i * 1000, easing: Easing.linear, useNativeDriver: true }),
          Animated.timing(anim, { toValue: -width, duration: 0, useNativeDriver: true }),
        ])
      ).start();
    });

    particleAnims.forEach(({ x, y, opacity }) => {
      Animated.loop(
        Animated.parallel([
          Animated.timing(x, { toValue: Math.random() * width, duration: 15000, easing: Easing.linear, useNativeDriver: true }),
          Animated.timing(y, { toValue: Math.random() * height, duration: 18000, easing: Easing.linear, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: Math.random() * 0.5 + 0.2, duration: 4000, useNativeDriver: true }),
        ])
      ).start();
    });
  }, []);

  const getPath = () => {
    const step = (width - 80) / (liveData.length - 1);
    let path = `M30,${100 - liveData[0] * 0.9}`;
    liveData.forEach((val, i) => {
      if (i > 0) path += ` L${30 + i * step},${100 - val * 0.9}`;
    });
    return path;
  };

  const handleRegister = async () => {
    // Client-side validation
    if (!username.trim() || !email.trim() || !mobile.trim() || !password || !confirmPassword) {
      Alert.alert('Error', 'All fields are required');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }
    if (password.length < 5) {
      Alert.alert('Error', 'Password must be at least 5 characters');
      return;
    }
    if (mobile.length !== 10) {
      Alert.alert('Error', 'Phone number must be 10 digits');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('http://10.74.195.137:2021/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: username.trim(),
          email: email.trim().toLowerCase(),
          mobile: mobile.trim(),
          password: password,
        }),
      });

      const responseText = await response.text();

      if (response.ok) {
        let data;
        try {
          data = JSON.parse(responseText);
        } catch {
          data = { accountNumber: 'Unknown' };
        }

        Alert.alert(
          'Registration Successful! 🎉',
          `Welcome ${data.username || username}!\n\nYour Account Number:\n${data.accountNumber || 'Generated'}\n\nYou can now login.`,
          [
            {
              text: 'Go to Login',
              onPress: () => router.replace('/CustomerLogin'),
            },
          ]
        );
      } else {
        // Handle error response
        let errorMessage = 'Registration failed. Please try again.';
        try {
          const errorData = JSON.parse(responseText);
          errorMessage = errorData.message || errorMessage;
        } catch {
          errorMessage = responseText || errorMessage;
        }

        Alert.alert('Registration Failed', errorMessage);
      }
    } catch (error) {
      console.error('Network error:', error);
      Alert.alert(
        'Connection Failed',
        'Cannot connect to server. Please check your internet or server status.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#001f3f', '#002a22', '#0a0a0a']} style={styles.background}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ flexGrow: 1 }}>

            {/* Background Effects */}
            {particleAnims.map(({ x, y, opacity }, i) => (
              <Animated.View key={i} style={[styles.particle, { transform: [{ translateX: x }, { translateY: y }], opacity }]} />
            ))}
            {['$', '€', '₹', '£'].map((s, i) => (
              <Animated.Text key={s} style={[styles.flowingSymbol, { transform: [{ translateX: symbolAnims[i] }], top: 100 + i * 80 }]}>
                {s}
              </Animated.Text>
            ))}

            <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: slideUp }] }]}>
              <Text style={styles.title}>CREATE ACCOUNT</Text>
              <Text style={styles.subtitle}>Secure Customer Registration</Text>

              <View style={styles.glassCard}>
                <Svg height={100} width={width - 60}>
                  <Path d={getPath()} stroke="#00ff41" strokeWidth={3} fill="none" />
                  {liveData.map((val, i) => (
                    <Circle key={i} cx={30 + i * ((width - 80) / (liveData.length - 1))} cy={100 - val * 0.9} r={4} fill="#00ff41" />
                  ))}
                </Svg>
                <Text style={styles.graphLabel}>System Online • Ready for Registration</Text>
              </View>

              <View style={styles.form}>
                <TextInput
                  style={styles.input}
                  placeholder="Username"
                  placeholderTextColor="#666"
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="words"
                />
                <TextInput
                  style={styles.input}
                  placeholder="Email Address"
                  placeholderTextColor="#666"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <TextInput
                  style={styles.input}
                  placeholder="Mobile Number"
                  placeholderTextColor="#666"
                  value={mobile}
                  onChangeText={setMobile}
                  keyboardType="phone-pad"
                  maxLength={10}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Password"
                  placeholderTextColor="#666"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />
                <TextInput
                  style={styles.input}
                  placeholder="Confirm Password"
                  placeholderTextColor="#666"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry
                />

                <TouchableOpacity onPress={handleRegister} disabled={isLoading}>
                  <Animated.View style={[styles.button, { transform: [{ scale: pulseScale }] }]}>
                    <Text style={styles.buttonText}>
                      {isLoading ? 'CREATING ACCOUNT...' : 'REGISTER'}
                    </Text>
                  </Animated.View>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => router.push('/CustomerLogin')} disabled={isLoading}>
                  <Text style={styles.linkText}>Already have an account? Login</Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  background: { flex: 1, position: 'relative' },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  particle: {
    position: 'absolute',
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#00ff41',
    shadowColor: '#00ff41',
    shadowOpacity: 0.6,
    shadowRadius: 8,
  },
  flowingSymbol: {
    position: 'absolute',
    fontSize: 50,
    color: '#00ff41',
    opacity: 0.25,
    fontWeight: '900',
  },
  title: { fontSize: 36, fontWeight: '900', color: '#00ff41', letterSpacing: 4, marginBottom: 10 },
  subtitle: { fontSize: 16, color: '#00ffaa', marginBottom: 40, letterSpacing: 1 },
  glassCard: {
    backgroundColor: 'rgba(0,255,65,0.08)',
    borderRadius: 20,
    padding: 20,
    width: width - 60,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,255,65,0.3)',
    marginBottom: 40,
  },
  graphLabel: { color: '#00ff88', marginTop: 12, fontSize: 14, fontWeight: '600' },
  form: { width: '100%', maxWidth: 380 },
  input: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    color: '#fff',
    padding: 18,
    borderRadius: 16,
    marginBottom: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#00ff41',
  },
  button: {
    backgroundColor: '#00ff41',
    paddingVertical: 20,
    borderRadius: 30,
    alignItems: 'center',
    marginVertical: 20,
    shadowColor: '#00ff41',
    shadowOpacity: 0.9,
    shadowRadius: 20,
    elevation: 15,
  },
  buttonText: { color: '#000', fontSize: 18, fontWeight: '800' },
  linkText: { color: '#00aaff', textAlign: 'center', fontSize: 15, marginTop: 10 },
});

export default CustomerRegister;