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
  Modal,
  Platform,
  RefreshControl,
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

const HIGH_VALUE_THRESHOLD = 100000; // ₹1,00,000
const MAX_HOPS_ALLOWED = 5;

const CustomerDashboard = () => {
  const router = useRouter();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(50)).current;
  const pulseScale = useRef(new Animated.Value(1)).current;
  const successScale = useRef(new Animated.Value(0)).current;
  const balancePulse = useRef(new Animated.Value(1)).current;

  const symbolAnims = useRef(Array.from({ length: 4 }, () => new Animated.Value(-width))).current;
  const particleAnims = useRef(Array.from({ length: 10 }, () => ({
    x: new Animated.Value(Math.random() * width),
    y: new Animated.Value(Math.random() * height),
    opacity: new Animated.Value(Math.random() * 0.4 + 0.1),
  }))).current;

  const baseData = [40, 65, 50, 85, 70, 95, 80];
  const [liveData, setLiveData] = useState(baseData);

  const [userEmail, setUserEmail] = useState('');
  const [balance, setBalance] = useState(0);
  const [userDetails, setUserDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [senderName, setSenderName] = useState("Loading...");
  const [senderAccount, setSenderAccount] = useState("••••••••");
  const [fullAccountNumber, setFullAccountNumber] = useState("");

  const [activeTab, setActiveTab] = useState('transfer');

  // Hops limit state (lifetime high-value transactions > ₹1,00,000)
  const [highValueCount, setHighValueCount] = useState(0); // hops used
  const [accountActive, setAccountActive] = useState(true); // from backend

  const [allTransactions, setAllTransactions] = useState([]);

  const [modalVisible, setModalVisible] = useState(false);
  const [step, setStep] = useState(1);
  const [recipientName, setRecipientName] = useState('');
  const [recipientAccount, setRecipientAccount] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [pin, setPin] = useState('');
  const [processing, setProcessing] = useState(false);

  const [addMoneyModalVisible, setAddMoneyModalVisible] = useState(false);
  const [addAmountInput, setAddAmountInput] = useState('');

  const [profileModalVisible, setProfileModalVisible] = useState(false);
  const [quickActionsModal, setQuickActionsModal] = useState(false);

  // API base URL - Fixed to your server
  const API_BASE_URL = 'http:// 10.74.195.137:2021/api';

  // Fetch hops count from the specific API endpoint
  const fetchHopsCount = async (email) => {
    try {
      console.log(`Fetching hops count from: ${API_BASE_URL}/balance/hops/${email}`);

      const response = await axios.get(
        `${API_BASE_URL}/balance/hops/${email}`,
        { timeout: 10000 }
      );

      console.log('Hops API response:', response.data);

      let hopsCount = 0;

      // ✅ CORRECT PARSING BASED ON BACKEND RESPONSE
      if (response.data && typeof response.data === 'object') {
        hopsCount = response.data.hopsUsed ?? 0;
      } else if (typeof response.data === 'number') {
        hopsCount = response.data;
      }

      console.log('Parsed hops count:', hopsCount);

      // ✅ Update state
      setHighValueCount(hopsCount);

      // ✅ Update account status
      const isActive = hopsCount < MAX_HOPS_ALLOWED;
      setAccountActive(isActive);

      // ✅ Persist locally
      await AsyncStorage.multiSet([
        ['highValueCount', hopsCount.toString()],
        ['accountActive', isActive ? 'true' : 'false'],
      ]);

      return hopsCount;
    } catch (error) {
      console.log('Error fetching hops count:', error);

      // 🔁 fallback to cache
      const savedHops = await AsyncStorage.getItem('highValueCount');
      const savedActive = await AsyncStorage.getItem('accountActive');

      if (savedHops) {
        setHighValueCount(parseInt(savedHops));
        setAccountActive(savedActive !== 'false');
        return parseInt(savedHops);
      }

      return 0;
    }
  };


  // Update hops count (increment by 1) - Call this after a successful high-value transfer
  const updateHopsCount = async (email) => {
    try {
      const newHopsCount = highValueCount + 1;
      console.log(`Updating hops count to: ${newHopsCount}`);

      // Update local state
      setHighValueCount(newHopsCount);

      // Check if account should be deactivated
      if (newHopsCount >= MAX_HOPS_ALLOWED) {
        setAccountActive(false);
        await AsyncStorage.setItem('accountActive', 'false');
        Alert.alert(
          'Account Restricted',
          `You have reached the lifetime limit of ${MAX_HOPS_ALLOWED} high-value transfers. Your account is now restricted.`
        );
      }

      await AsyncStorage.setItem('highValueCount', newHopsCount.toString());

      // Note: If you have a backend endpoint to update hops, call it here
      // Example: await axios.post(`${API_BASE_URL}/balance/update-hops`, { email, hops: newHopsCount });

      return newHopsCount;
    } catch (error) {
      console.log('Error updating hops count:', error);
      return highValueCount + 1;
    }
  };

  // Fetch user profile including user details
  const fetchUserProfile = async (forceRefresh = false) => {
    try {
      if (!forceRefresh) setLoading(true);

      const email = await AsyncStorage.getItem('userEmail');
      if (!email) {
        Alert.alert('Session Expired', 'Please login again.');
        router.replace('/CustomerLogin');
        return;
      }

      setUserEmail(email);

      // Fetch user details
      try {
        const response = await axios.get(`${API_BASE_URL}/auth/user/${email}`, {
          timeout: 10000
        });

        if (response.data) {
          const user = response.data;
          setUserDetails(user);
          setSenderName(user.fullName || user.name || user.username || user.email || 'User');
          setFullAccountNumber(user.accountNumber || '');
          setSenderAccount(user.accountNumber ? `••••${user.accountNumber.slice(-4)}` : '••••0000');

          await AsyncStorage.multiSet([
            ['userData', JSON.stringify(user)],
            ['userName', user.fullName || user.name || user.username || user.email || 'User'],
            ['accountNumber', user.accountNumber || ''],
          ]);
        }
      } catch (userError) {
        console.log('Error fetching user details:', userError);
        // Load from cache
        const savedData = await AsyncStorage.getItem('userData');
        const savedName = await AsyncStorage.getItem('userName');
        const savedAccount = await AsyncStorage.getItem('accountNumber');

        if (savedData) {
          const userData = JSON.parse(savedData);
          setUserDetails(userData);
          setSenderName(savedName || userData.fullName || userData.name || userData.email || 'User');
          setFullAccountNumber(savedAccount || userData.accountNumber || '');
          setSenderAccount(savedAccount ? `••••${savedAccount.slice(-4)}` : '••••0000');
        }
      }

      // Fetch hops count from the specific API
      await fetchHopsCount(email);

      // Fetch balance
      await fetchBalance(email);

      // Fetch transactions
      if (fullAccountNumber) {
        const sentTx = await fetchSentTransactions(email);
        const receivedTx = await fetchReceivedTransactions(fullAccountNumber);

        const allTx = [...sentTx, ...receivedTx].sort((a, b) => b.timestamp - a.timestamp);
        setAllTransactions(allTx);
        await AsyncStorage.setItem('userTransactions', JSON.stringify(allTx));
      }

      setLoading(false);
      setRefreshing(false);
    } catch (error) {
      console.log('Error in fetchUserProfile:', error);
      setLoading(false);
      setRefreshing(false);

      // Try to load from cache
      try {
        const savedBalance = await AsyncStorage.getItem('userBalance');
        const savedTx = await AsyncStorage.getItem('userTransactions');
        const savedName = await AsyncStorage.getItem('userName');
        const savedAccount = await AsyncStorage.getItem('accountNumber');
        const savedHops = await AsyncStorage.getItem('highValueCount');
        const savedActive = await AsyncStorage.getItem('accountActive');

        if (savedBalance) setBalance(parseFloat(savedBalance));
        if (savedTx) setAllTransactions(JSON.parse(savedTx));
        if (savedName) setSenderName(savedName);
        if (savedAccount) {
          setFullAccountNumber(savedAccount);
          setSenderAccount(`••••${savedAccount.slice(-4)}`);
        }
        if (savedHops) setHighValueCount(parseInt(savedHops) || 0);
        if (savedActive === 'false') {
          setAccountActive(false);
        } else {
          setAccountActive(true);
        }
      } catch (e) {
        console.log('Error loading from cache:', e);
      }

      Alert.alert('Connection Error', 'Could not load latest data. Using cached information.');
    }
  };

  // Fetch balance from API
  const fetchBalance = async (email) => {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/balance/${email}`,
        { timeout: 10000 }
      );

      const newBalance = parseFloat(response.data);

      if (!isNaN(newBalance)) {
        setBalance(newBalance);
        await AsyncStorage.setItem('userBalance', newBalance.toString());

        Animated.sequence([
          Animated.timing(balancePulse, { toValue: 1.1, duration: 200, useNativeDriver: true }),
          Animated.timing(balancePulse, { toValue: 1, duration: 200, useNativeDriver: true }),
        ]).start();

        return newBalance;
      }

      return 0;
    } catch (error) {
      console.log('Error fetching balance:', error);
      const cached = await AsyncStorage.getItem('userBalance');
      if (cached) {
        const cachedBalance = parseFloat(cached);
        setBalance(cachedBalance);
        return cachedBalance;
      }
      return 0;
    }
  };

  // Add money to account
  const addMoneyToAccount = async (amount) => {
    const email = await AsyncStorage.getItem('userEmail');

    const response = await axios.post(
      `${API_BASE_URL}/balance/add`,
      {
        email,
        accountNumber: fullAccountNumber,
        amount: amount.toString(),
      },
      { timeout: 10000 }
    );

    const updatedBalance = parseFloat(response.data.balance);

    setBalance(updatedBalance);
    await AsyncStorage.setItem('userBalance', updatedBalance.toString());

    return {
      success: true,
      message: `₹${amount} added successfully`,
      newBalance: updatedBalance,
    };
  };

  // Send money transaction
  const sendMoneyTransaction = async (transactionData) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/transactions/send`, {
        senderEmail: transactionData.senderEmail,
        senderAccountNumber: transactionData.senderAccountNumber,
        receiverName: transactionData.receiverName,
        receiverAccountNumber: transactionData.receiverAccountNumber,
        amount: parseFloat(transactionData.amount),
        note: transactionData.note || `Transfer to ${transactionData.receiverName}`
      }, {
        timeout: 15000
      });

      return response.data;
    } catch (error) {
      console.log('Send money error:', error);
      throw new Error(error.response?.data?.message || error.message || 'Transaction failed');
    }
  };

  // Fetch sent transactions
  const fetchSentTransactions = async (email) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/transactions/sent/${email}`, {
        timeout: 10000
      });

      if (response.data && Array.isArray(response.data)) {
        return response.data.map(tx => ({
          id: `${tx.id || tx._id}-${tx.createdAt}-${Math.random()}`,

          to: tx.receiverName || tx.receiverAccountNumber || 'Unknown',
          amount: -Math.abs(tx.amount || 0),
          date: tx.createdAt ? new Date(tx.createdAt).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          }) : new Date().toLocaleDateString(),
          status: tx.status || 'Completed',
          note: tx.note || '',
          type: 'debit',
          accountNumber: tx.receiverAccountNumber || '',
          timestamp: tx.createdAt ? new Date(tx.createdAt).getTime() : Date.now(),
          isHighValue: Math.abs(tx.amount || 0) > HIGH_VALUE_THRESHOLD
        })).sort((a, b) => b.timestamp - a.timestamp);
      }
      return [];
    } catch (error) {
      console.log('Error fetching sent transactions:', error);
      return [];
    }
  };

  // Fetch received transactions
  const fetchReceivedTransactions = async (accountNumber) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/transactions/received/${accountNumber}`, {
        timeout: 10000
      });

      if (response.data && Array.isArray(response.data)) {
        return response.data.map(tx => ({
         id: `${tx.id || tx._id}-${tx.createdAt}-${Math.random()}`,
          to: tx.senderName || tx.senderAccountNumber || 'Unknown',
          amount: Math.abs(tx.amount || 0),
          date: tx.createdAt ? new Date(tx.createdAt).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          }) : new Date().toLocaleDateString(),
          status: tx.status || 'Completed',
          note: tx.note || '',
          type: 'credit',
          accountNumber: tx.senderAccountNumber || '',
          timestamp: tx.createdAt ? new Date(tx.createdAt).getTime() : Date.now(),
          isHighValue: Math.abs(tx.amount || 0) > HIGH_VALUE_THRESHOLD
        })).sort((a, b) => b.timestamp - a.timestamp);
      }
      return [];
    } catch (error) {
      console.log('Error fetching received transactions:', error);
      return [];
    }
  };

  useEffect(() => {
    const loadData = async () => {
      const email = await AsyncStorage.getItem('userEmail');
      if (!email) {
        setLoading(false);
        return;
      }

      await fetchUserProfile();
    };

    loadData();

    // Animations
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
      Animated.timing(slideUp, { toValue: 0, duration: 1500, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseScale, { toValue: 1.05, duration: 1200, useNativeDriver: true }),
        Animated.timing(pulseScale, { toValue: 1, duration: 1200, useNativeDriver: true }),
      ])
    ).start();

    symbolAnims.forEach((anim, i) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, { toValue: width + 100, duration: 7000 + i * 1200, easing: Easing.linear, useNativeDriver: true }),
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

    const interval = setInterval(() => {
      setLiveData(prev => prev.map(v => Math.max(20, Math.min(100, v + (Math.random() - 0.5) * 10))));
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const getPath = () => {
    const graphHeight = 100;
    const paddingX = 30;
    const usableWidth = width - 80 - paddingX * 2;
    const step = usableWidth / (liveData.length - 1);
    let path = `M${paddingX},${graphHeight - liveData[0] * 0.9}`;
    liveData.forEach((val, i) => {
      if (i > 0) path += ` L${paddingX + i * step},${graphHeight - val * 0.9}`;
    });
    return path;
  };

  const handleLogout = async () => {
    Alert.alert(
      'Confirm Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.multiRemove([
                'userEmail',
                'userBalance',
                'userTransactions',
                'userData',
                'userName',
                'accountNumber',
                'highValueCount',
                'accountActive',
                'isLoggedIn',
              ]);

              router.replace('/CustomerLogin');
            } catch (error) {
              Alert.alert('Error', 'Logout failed');
            }
          }
        }
      ]
    );
  };

  const resetForm = () => {
    setRecipientName('');
    setRecipientAccount('');
    setAmount('');
    setNote('');
    setPin('');
    setStep(1);
    Animated.timing(successScale, { toValue: 0, duration: 0, useNativeDriver: true }).start();
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchUserProfile(true);
  };

  const handleNext = async () => {
    const transferAmount = parseFloat(amount || 0);

    if (step === 1) {
      if (!recipientName || !recipientAccount || !amount || transferAmount <= 0) {
        Alert.alert('Error', 'Please fill all fields correctly');
        return;
      }
      if (transferAmount > balance) {
        Alert.alert('Insufficient Funds', `You need ₹${(transferAmount - balance).toFixed(2)} more`);
        return;
      }

      // Check account active status
      if (!accountActive) {
        Alert.alert('Account Restricted', 'Your account has been deactivated due to exceeding high-value transaction limits.');
        return;
      }

      // Check hops limit for high-value transfer
      if (transferAmount > HIGH_VALUE_THRESHOLD) {
        if (highValueCount >= MAX_HOPS_ALLOWED) {
          Alert.alert('Limit Exceeded', `You have reached the lifetime limit of ${MAX_HOPS_ALLOWED} high-value transactions (> ₹1,00,000). Your account is now restricted.`);
          return;
        }
      }

      setStep(2);
    } else if (step === 2) {
      setStep(3);
    } else if (step === 3) {
      if (pin !== '1234') {
        Alert.alert('Invalid PIN', 'Incorrect PIN. Please try again.');
        setPin('');
        return;
      }

      setProcessing(true);

      try {
        const email = await AsyncStorage.getItem('userEmail');
        if (!email) throw new Error('User email not found');

        const transactionData = {
          senderEmail: email,
          senderAccountNumber: fullAccountNumber,
          receiverName: recipientName,
          receiverAccountNumber: recipientAccount,
          amount: transferAmount,
          note: note || `Transfer to ${recipientName}`
        };

        const result = await sendMoneyTransaction(transactionData);

        if (result && result.success !== false) {
          // If it's a high-value transfer, update hops count
          if (transferAmount > HIGH_VALUE_THRESHOLD) {
            await updateHopsCount(email);
          }

          // Refresh balance
          await fetchBalance(email);

          // Add to local transactions
          const newTx = {
            id: result.transactionId || Date.now(),
            to: recipientName,
            amount: -transferAmount,
            date: 'Just now',
            status: 'Completed',
            note: note || '',
            accountNumber: recipientAccount,
            type: 'debit',
            timestamp: Date.now(),
            isHighValue: transferAmount > HIGH_VALUE_THRESHOLD
          };

          const updatedTransactions = [newTx, ...allTransactions];
          setAllTransactions(updatedTransactions);
          await AsyncStorage.setItem('userTransactions', JSON.stringify(updatedTransactions));

          setStep(4);
          Animated.spring(successScale, { toValue: 1, friction: 6, useNativeDriver: true }).start();

          setTimeout(() => {
            setModalVisible(false);
            setProcessing(false);
            resetForm();
          }, 2500);
        } else {
          throw new Error(result?.message || 'Transaction failed');
        }
      } catch (error) {
        console.log('Transfer error:', error);
        Alert.alert('Transfer Failed', error.message || 'Please try again later');
        setProcessing(false);
      }
    }
  };

  const openAddMoneyModal = () => {
    setAddAmountInput('');
    setAddMoneyModalVisible(true);
  };

  const confirmAddMoney = async () => {
    const addAmount = parseFloat(addAmountInput);
    if (isNaN(addAmount) || addAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid positive amount');
      return;
    }

    setProcessing(true);
    try {
      const result = await addMoneyToAccount(addAmount);

      if (result.success) {
        Alert.alert('Success', result.message);
        setAddMoneyModalVisible(false);

        Animated.sequence([
          Animated.timing(balancePulse, { toValue: 1.2, duration: 200, useNativeDriver: true }),
          Animated.timing(balancePulse, { toValue: 1, duration: 200, useNativeDriver: true }),
        ]).start();
      }
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to add money');
    } finally {
      setProcessing(false);
    }
  };

  const NavbarButton = ({ title, icon, active, onPress }) => (
    <TouchableOpacity style={styles.navBtn} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.navIcon, active && styles.activeNavIcon]}>
        <Text style={styles.navIconText}>{icon}</Text>
      </View>
      <Text style={[styles.navText, active && styles.activeNavText]}>{title}</Text>
    </TouchableOpacity>
  );

  const QuickActionButton = ({ icon, title, onPress, color = '#00ff41' }) => (
    <TouchableOpacity style={styles.quickActionBtn} onPress={onPress}>
      <View style={[styles.quickActionIcon, { backgroundColor: color + '20' }]}>
        <Text style={[styles.quickActionIconText, { color }]}>{icon}</Text>
      </View>
      <Text style={styles.quickActionTitle}>{title}</Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={['#001f3f', '#002a22', '#0a0a0a']} style={[styles.background, styles.loadingContainer]}>
          <ActivityIndicator size="large" color="#00ff41" />
          <Text style={styles.loadingText}>Loading your account...</Text>
          <Text style={styles.loadingSubtext}>Server: {API_BASE_URL}</Text>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#001f3f', '#002a22', '#0a0a0a']} style={styles.background}>
        {particleAnims.map(({ x, y, opacity }, i) => (
          <Animated.View key={i} style={[styles.particle, { transform: [{ translateX: x }, { translateY: y }], opacity }]} />
        ))}
        {['$', '€', '₹', '£'].map((s, i) => (
          <Animated.Text key={s} style={[styles.flowingSymbol, { transform: [{ translateX: symbolAnims[i] }], top: 80 + i * 80 }]}>
            {s}
          </Animated.Text>
        ))}

        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#00ff41']} tintColor="#00ff41" />
          }
        >
          <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: slideUp }] }]}>
            <View style={styles.headerSection}>
              <View>
                <Text style={styles.welcome}>Welcome Back,</Text>
                <Text style={styles.userName}>{senderName}</Text>
                <Text style={styles.userEmail}>{userEmail}</Text>
              </View>
              <TouchableOpacity onPress={handleLogout}>
                <Text style={styles.logoutBtn}>Logout</Text>
              </TouchableOpacity>
            </View>

            <Animated.View style={[styles.balanceCard, { transform: [{ scale: balancePulse }] }]}>
              <Text style={styles.balanceLabel}>Available Balance</Text>
              <Text style={styles.balanceAmount}>
                ₹{balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </Text>
              <Text style={styles.accountInfo}>A/c {senderAccount} • {senderName}</Text>

              <View style={styles.balanceActions}>
                <TouchableOpacity style={styles.addMoneyBtn} onPress={openAddMoneyModal}>
                  <Text style={styles.addMoneyText}>+ Add Money</Text>
                </TouchableOpacity>
              
              </View>

              {/* Hops Limit Display - Now showing from API */}
              <View style={styles.limitsContainer}>
                <View style={styles.limitRow}>
                  <Text style={styles.limitLabel}>Hops Used:</Text>
                  <Text style={[styles.limitValue, { color: highValueCount >= MAX_HOPS_ALLOWED ? '#ff4444' : highValueCount >= 3 ? '#ff9900' : '#00ff41' }]}>
                    {highValueCount}/{MAX_HOPS_ALLOWED} 
                  </Text>
                </View>
                <View style={styles.limitRow}>
                  <Text style={styles.limitLabel}>High-Value Threshold:</Text>
                  <Text style={styles.limitValue}>₹{HIGH_VALUE_THRESHOLD.toLocaleString('en-IN')}+</Text>
                </View>
                {!accountActive && (
                  <View style={styles.limitRow}>
                    <Text style={[styles.limitLabel, { color: '#ff4444' }]}>Account Status:</Text>
                    <Text style={[styles.limitValue, { color: '#ff4444' }]}>DEACTIVATED</Text>
                  </View>
                )}
                {accountActive && highValueCount >= MAX_HOPS_ALLOWED && (
                  <View style={styles.limitRow}>
                    <Text style={[styles.limitLabel, { color: '#ff9900' }]}>Warning:</Text>
                    <Text style={[styles.limitValue, { color: '#ff9900' }]}>Limit Reached</Text>
                  </View>
                )}
              </View>
            </Animated.View>

            <View style={styles.graphCard}>
              <Svg height={120} width={width - 60}>
                <Path d={getPath()} stroke="#00ff41" strokeWidth={3} fill="none" />
                {liveData.map((val, i) => {
                  const paddingX = 30;
                  const usableWidth = width - 80 - paddingX * 2;
                  const step = usableWidth / (liveData.length - 1);
                  return (
                    <Circle key={i} cx={paddingX + i * step} cy={100 - val * 0.9} r={5} fill="#00ff41" />
                  );
                })}
              </Svg>
              <Text style={styles.graphLabel}>Real-Time Transaction Activity</Text>
            </View>

            {activeTab === 'transfer' && (
              <>
                <TouchableOpacity
                  onPress={() => {
                    if (!accountActive) {
                      Alert.alert('Account Restricted', 'Your account is deactivated due to exceeding high-value transfer limits.');
                    } else {
                      setModalVisible(true);
                    }
                  }}
                >
                  <Animated.View style={[styles.transferBtn, { transform: [{ scale: pulseScale }] }]}>
                    <Text style={styles.transferText}>
                      {accountActive ? 'Transfer Money' : 'Account Restricted'}
                    </Text>
                  </Animated.View>
                </TouchableOpacity>

                <Text style={styles.sectionTitle}>Recent Transactions</Text>
                {allTransactions.length > 0 ? (
                  allTransactions.slice(0, 5).map(tx => (
                    <View key={tx.id} style={styles.txRow}>
                      <View style={styles.txIconContainer}>
                        <Text style={styles.txIcon}>
                          {tx.type === 'credit' ? '⬇️' : '⬆️'}
                          {tx.isHighValue && ' 💎'}
                        </Text>
                      </View>
                      <View style={styles.txDetails}>
                        <Text style={styles.txName}>{tx.to}</Text>
                        <Text style={styles.txDate}>{tx.date} • {tx.status}</Text>
                        {tx.isHighValue && <Text style={styles.highValueBadge}>HIGH VALUE</Text>}
                        {tx.note ? <Text style={styles.txNote}>{tx.note}</Text> : null}
                      </View>
                      <Text style={[styles.txAmount, { color: tx.amount > 0 ? '#00ff88' : '#ff6b6b' }]}>
                        {tx.amount > 0 ? '+' : ''}₹{Math.abs(tx.amount).toFixed(2)}
                      </Text>
                    </View>
                  ))
                ) : (
                  <View style={styles.noDataContainer}>
                    <Text style={styles.noDataText}>No transactions yet</Text>
                    <Text style={styles.noDataSubtext}>Your transactions will appear here</Text>
                  </View>
                )}
              </>
            )}

            {activeTab === 'history' && (
              <>
                <Text style={styles.sectionTitle}>Full Transaction History</Text>
                {allTransactions.length > 0 ? (
                  allTransactions.map((tx, index) => (
                    <View
                      key={`${tx.id}-${tx.timestamp}-${index}`}
                      style={styles.txRow}
                    >
                      <View style={styles.historyIconContainer}>
                        <Text style={styles.historyIcon}>
                          {tx.type === 'credit' ? '⬇️' : '⬆️'}
                          {tx.isHighValue && ' 💎'}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.historyName}>{tx.to}</Text>
                        <Text style={styles.historyDate}>{tx.date} • {tx.status}</Text>
                        {tx.isHighValue && <Text style={styles.highValueBadge}>HIGH VALUE TRANSFER</Text>}
                        {tx.note ? <Text style={styles.historyNote}>Note: {tx.note}</Text> : null}
                        {tx.accountNumber ? <Text style={styles.historyAccount}>A/c: {tx.accountNumber}</Text> : null}
                      </View>
                      <Text style={[styles.historyAmount, { color: tx.amount > 0 ? '#00ff88' : '#ff6b6b' }]}>
                        {tx.amount > 0 ? '+' : ''}₹{Math.abs(tx.amount).toFixed(2)}
                      </Text>
                    </View>
                  ))
                ) : (
                  <View style={styles.noDataContainer}>
                    <Text style={styles.noDataText}>No transaction history available</Text>
                    <Text style={styles.noDataSubtext}>Make your first transaction to see history</Text>
                  </View>
                )}
              </>
            )}
          </Animated.View>
        </ScrollView>

        <Animated.View style={[styles.navbar, { opacity: fadeAnim }]}>
          <NavbarButton title="Transfer" icon="💸" active={activeTab === 'transfer'} onPress={() => setActiveTab('transfer')} />
          <NavbarButton title="History" icon="📜" active={activeTab === 'history'} onPress={() => setActiveTab('history')} />
          <NavbarButton title="Profile" icon="👤" active={false} onPress={() => setProfileModalVisible(true)} />
        </Animated.View>

        {/* Transfer Modal */}
        <Modal visible={modalVisible} transparent animationType="slide">
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>Send Money</Text>

                <View style={styles.accountBox}>
                  <Text style={styles.accountBoxLabel}>From (Your Account)</Text>
                  <Text style={styles.accountBoxName}>{senderName}</Text>
                  <Text style={styles.accountBoxEmail}>{userEmail}</Text>
                  <Text style={styles.accountBoxNumber}>A/c: {fullAccountNumber || 'Not Available'}</Text>
                  <Text style={styles.accountBoxBalance}>Available Balance: ₹{balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</Text>

                  {/* Hops info in modal */}
                  <View style={styles.hopsInfoContainer}>
                    <Text style={styles.hopsInfoLabel}>High-Value Transfers Used:</Text>
                    <Text style={[styles.hopsInfoValue, { color: highValueCount >= MAX_HOPS_ALLOWED ? '#ff4444' : highValueCount >= 3 ? '#ff9900' : '#00ff41' }]}>
                      {highValueCount}/{MAX_HOPS_ALLOWED} (Lifetime)
                    </Text>
                    {parseFloat(amount || 0) > HIGH_VALUE_THRESHOLD && highValueCount < MAX_HOPS_ALLOWED && (
                      <Text style={styles.hopsWarning}>
                        ⚠️ This transfer will use 1 of your remaining {MAX_HOPS_ALLOWED - highValueCount} high-value transfers
                      </Text>
                    )}
                    {parseFloat(amount || 0) > HIGH_VALUE_THRESHOLD && highValueCount >= MAX_HOPS_ALLOWED && (
                      <Text style={styles.hopsError}>
                        ❌ You have no high-value transfers remaining. Max: ₹{HIGH_VALUE_THRESHOLD.toLocaleString('en-IN')}
                      </Text>
                    )}
                  </View>
                </View>

                {step === 1 && (
                  <>
                    <Text style={styles.toLabel}>To (Recipient)</Text>
                    <TextInput style={styles.modalInput} placeholder="Recipient Name" placeholderTextColor="#666" value={recipientName} onChangeText={setRecipientName} editable={!processing} />
                    <TextInput style={styles.modalInput} placeholder="Account Number / UPI ID" placeholderTextColor="#666" value={recipientAccount} onChangeText={setRecipientAccount} editable={!processing} />
                    <TextInput style={styles.modalInput} placeholder="Amount (₹)" placeholderTextColor="#666" value={amount} onChangeText={setAmount} keyboardType="numeric" editable={!processing} />
                    <TextInput style={styles.modalInput} placeholder="Note (optional)" placeholderTextColor="#666" value={note} onChangeText={setNote} editable={!processing} />

                    {parseFloat(amount || 0) > HIGH_VALUE_THRESHOLD && (
                      <Text style={{ color: highValueCount >= MAX_HOPS_ALLOWED ? '#ff4444' : '#ff9900', fontSize: 14, textAlign: 'center', marginVertical: 10 }}>
                        {highValueCount >= MAX_HOPS_ALLOWED
                          ? '❌ High-value transfer blocked (limit reached)'
                          : `⚠️ This counts as hop ${highValueCount + 1}/${MAX_HOPS_ALLOWED}`}
                      </Text>
                    )}

                    <TouchableOpacity onPress={handleNext} disabled={processing}>
                      <View style={[styles.nextBtn, processing && styles.disabledBtn]}>
                        <Text style={styles.nextBtnText}>{processing ? 'Processing...' : 'Review Transfer →'}</Text>
                      </View>
                    </TouchableOpacity>
                  </>
                )}

                {step === 2 && (
                  <>
                    <Text style={styles.modalTitle}>Confirm Transfer</Text>
                    <View style={styles.confirmSection}>
                      <Text style={styles.confirmSectionTitle}>From</Text>
                      <Text style={styles.confirmValue}>{senderName}</Text>
                      <Text style={styles.confirmValue}>{userEmail}</Text>
                      <Text style={styles.confirmValue}>A/c: {fullAccountNumber || senderAccount}</Text>
                    </View>
                    <View style={styles.confirmSection}>
                      <Text style={styles.confirmSectionTitle}>To</Text>
                      <Text style={styles.confirmValue}>{recipientName}</Text>
                      <Text style={styles.confirmValue}>{recipientAccount}</Text>
                    </View>
                    <View style={styles.confirmSection}>
                      <Text style={styles.confirmSectionTitle}>Amount</Text>
                      <Text style={styles.confirmAmount}>₹{parseFloat(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</Text>
                      {parseFloat(amount || 0) > HIGH_VALUE_THRESHOLD && (
                        <Text style={{ color: '#ff9900', fontSize: 14, marginTop: 8 }}>
                          ⚠️ High-value transfer (counts as 1 hop)
                        </Text>
                      )}
                      {note ? <Text style={styles.confirmNote}>Note: {note}</Text> : null}
                    </View>
                    <TouchableOpacity onPress={handleNext} disabled={processing}>
                      <View style={[styles.nextBtn, processing && styles.disabledBtn]}>
                        <Text style={styles.nextBtnText}>{processing ? 'Processing...' : 'Enter PIN →'}</Text>
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setStep(1)} disabled={processing}>
                      <Text style={styles.backText}>← Back</Text>
                    </TouchableOpacity>
                  </>
                )}

                {step === 3 && (
                  <>
                    <Text style={styles.modalTitle}>Enter Transaction PIN</Text>
                    <Text style={styles.pinHint}>Demo PIN: 1234</Text>
                    <TextInput style={styles.pinInput} placeholder="••••" placeholderTextColor="#666" value={pin} onChangeText={setPin} keyboardType="numeric" maxLength={4} secureTextEntry editable={!processing} />
                    <TouchableOpacity onPress={handleNext} disabled={pin.length !== 4 || processing}>
                      <View style={[styles.nextBtn, (pin.length !== 4 || processing) && styles.disabledBtn]}>
                        <Text style={styles.nextBtnText}>{processing ? 'Processing...' : 'Send Money'}</Text>
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setStep(2)} disabled={processing}>
                      <Text style={styles.backText}>← Back</Text>
                    </TouchableOpacity>
                  </>
                )}

                {step === 4 && (
                  <View style={styles.successContainer}>
                    <Animated.View style={{ transform: [{ scale: successScale }] }}>
                      <Text style={styles.successCheck}>✓</Text>
                    </Animated.View>
                    <Text style={styles.successTitle}>Payment Successful!</Text>
                    <Text style={styles.successAmount}>₹{parseFloat(amount || 0).toFixed(2)}</Text>
                    <Text style={styles.successText}>Sent to {recipientName}</Text>
                    {parseFloat(amount || 0) > HIGH_VALUE_THRESHOLD && (
                      <Text style={styles.hopsUpdatedText}>
                        High-value transfers used: {highValueCount + 1}/{MAX_HOPS_ALLOWED}
                      </Text>
                    )}
                    <Text style={styles.successSubtext}>Transaction ID: {Date.now().toString(36).toUpperCase()}</Text>
                  </View>
                )}

                {step < 4 && (
                  <TouchableOpacity onPress={() => { setModalVisible(false); resetForm(); }} disabled={processing}>
                    <Text style={styles.cancelText}>Cancel</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* Add Money Modal */}
        <Modal visible={addMoneyModalVisible} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Add Money</Text>
              <Text style={{ color: '#aaa', textAlign: 'center', marginBottom: 20, fontSize: 16 }}>
                Enter amount to add to your account
              </Text>

              <TextInput
                style={styles.modalInput}
                placeholder="Enter Amount (₹)"
                placeholderTextColor="#666"
                value={addAmountInput}
                onChangeText={setAddAmountInput}
                keyboardType="numeric"
                editable={!processing}
              />

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 30 }}>
                <TouchableOpacity
                  onPress={() => setAddMoneyModalVisible(false)}
                  disabled={processing}
                  style={[styles.nextBtn, { backgroundColor: '#ff4444', flex: 0.45 }]}
                >
                  <Text style={styles.nextBtnText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={confirmAddMoney}
                  disabled={processing || !addAmountInput.trim()}
                  style={[styles.nextBtn, { flex: 0.45, opacity: processing || !addAmountInput.trim() ? 0.6 : 1 }]}
                >
                  <Text style={styles.nextBtnText}>
                    {processing ? 'Adding...' : 'Add Money'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Profile Modal */}
        <Modal visible={profileModalVisible} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <ScrollView contentContainerStyle={styles.profileScrollContent}>
              <View style={[styles.modalContent, { paddingBottom: 40 }]}>
                <Text style={styles.modalTitle}>My Profile</Text>

                {userDetails ? (
                  <View style={styles.profileInfo}>
                    <View style={styles.profileHeader}>
                      <View style={styles.profileAvatar}>
                        <Text style={styles.profileAvatarText}>
                          {senderName.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <Text style={styles.profileUserName}>{senderName}</Text>
                      <Text style={styles.profileUserEmail}>{userEmail}</Text>
                    </View>

                    <View style={styles.profileSection}>
                      <Text style={styles.profileLabel}>Full Name</Text>
                      <Text style={styles.profileValue}>{senderName}</Text>
                    </View>

                    <View style={styles.profileSection}>
                      <Text style={styles.profileLabel}>Email Address</Text>
                      <Text style={styles.profileValue}>{userEmail || 'N/A'}</Text>
                    </View>

                    <View style={styles.profileSection}>
                      <Text style={styles.profileLabel}>Account Number</Text>
                      <Text style={styles.profileValueHighlight}>{fullAccountNumber || 'Not Available'}</Text>
                    </View>

                    <View style={[styles.profileSection, styles.balanceSection]}>
                      <Text style={styles.profileLabel}>Current Balance</Text>
                      <Text style={styles.profileAmount}>₹{balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</Text>
                    </View>

                    {/* Hops/Limits Section in Profile */}
                    <View style={[styles.profileSection, styles.limitsSection]}>
                      <Text style={styles.profileLabel}>Transfer Limits</Text>

                      <View style={styles.profileLimitRow}>
                        <Text style={styles.profileLimitLabel}>Hops Used:</Text>
                        <Text style={[styles.profileLimitValue, { color: highValueCount >= MAX_HOPS_ALLOWED ? '#ff4444' : highValueCount >= 3 ? '#ff9900' : '#00ff41' }]}>
                          {highValueCount}/{MAX_HOPS_ALLOWED} 
                        </Text>
                      </View>

                      <View style={styles.profileLimitRow}>
                        <Text style={styles.profileLimitLabel}>High-Value Threshold:</Text>
                        <Text style={styles.profileLimitValue}>₹{HIGH_VALUE_THRESHOLD.toLocaleString('en-IN')}+</Text>
                      </View>

                      <View style={styles.profileLimitRow}>
                        <Text style={styles.profileLimitLabel}>Account Status:</Text>
                        <Text style={[styles.profileLimitValue, { color: accountActive ? '#00ff41' : '#ff4444' }]}>
                          {accountActive ? 'ACTIVE' : 'DEACTIVATED'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.profileStatsContainer}>
                      <View style={styles.profileStatBox}>
                        <Text style={styles.profileStatLabel}>Total Transactions</Text>
                        <Text style={styles.profileStatValue}>{allTransactions.length}</Text>
                      </View>
                      <View style={styles.profileStatBox}>
                        <Text style={styles.profileStatLabel}>High-Value Transactions</Text>
                        <Text style={styles.profileStatValue}>
                          {allTransactions.filter(tx => tx.isHighValue).length}
                        </Text>
                      </View>
                    </View>

                

                  
                  </View>
                ) : (
                  <View style={styles.loadingProfileContainer}>
                    <ActivityIndicator size="large" color="#00ff41" />
                    <Text style={styles.loadingProfileText}>Loading profile...</Text>
                  </View>
                )}

                <TouchableOpacity onPress={() => setProfileModalVisible(false)}>
                  <View style={styles.closeBtn}>
                    <Text style={styles.closeBtnText}>Close</Text>
                  </View>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </Modal>

        {/* Quick Actions Modal */}
        <Modal visible={quickActionsModal} transparent animationType="fade">
          <TouchableOpacity style={styles.quickActionsOverlay} activeOpacity={1} onPress={() => setQuickActionsModal(false)}>
            <View style={styles.quickActionsContent}>
              <Text style={styles.quickActionsTitle}>Quick Actions</Text>

              <View style={styles.quickActionsGrid}>
                <QuickActionButton icon="💰" title="Add Money" onPress={openAddMoneyModal} color="#00ff41" />
                <QuickActionButton icon="📱" title="UPI Transfer" onPress={() => { setQuickActionsModal(false); setModalVisible(true); }} color="#00b4ff" />
                <QuickActionButton icon="📄" title="Statement" onPress={() => { setQuickActionsModal(false); setActiveTab('history'); }} color="#ff9900" />
                <QuickActionButton icon="🔄" title="Refresh" onPress={() => { setQuickActionsModal(false); onRefresh(); }} color="#00ff88" />
              </View>

              <TouchableOpacity onPress={() => setQuickActionsModal(false)} style={styles.quickActionsClose}>
                <Text style={styles.quickActionsCloseText}>Close</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  background: { flex: 1, position: 'relative' },
  content: { padding: 20, paddingTop: 40, paddingBottom: 100 },
  particle: { position: 'absolute', width: 6, height: 6, borderRadius: 3, backgroundColor: '#00ff41', shadowColor: '#00ff41', shadowOpacity: 0.7, shadowRadius: 10 },
  flowingSymbol: { position: 'absolute', fontSize: 50, color: '#00ff41', opacity: 0.25, fontWeight: '900' },

  loadingContainer: { justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: '#00ff41', fontSize: 18, marginTop: 20, fontWeight: '600' },
  loadingSubtext: { color: '#888', fontSize: 12, marginTop: 10 },

  headerSection: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  welcome: { fontSize: 16, color: '#00ffaa' },
  userName: { fontSize: 24, fontWeight: 'bold', color: '#00ff41' },
  userEmail: { fontSize: 14, color: '#888', marginTop: 2 },
  logoutBtn: { color: '#ff6b6b', fontSize: 14, fontWeight: '600', paddingHorizontal: 16, paddingVertical: 8, backgroundColor: 'rgba(255,107,107,0.2)', borderRadius: 20 },

  balanceCard: {
    backgroundColor: 'rgba(0, 255, 65, 0.12)',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 65, 0.4)',
    marginBottom: 30,
    shadowColor: '#00ff41',
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 15
  },
  balanceLabel: { fontSize: 16, color: '#00ff88', marginBottom: 10 },
  balanceAmount: { fontSize: 40, fontWeight: '900', color: '#00ff41', letterSpacing: 1 },
  accountInfo: { fontSize: 15, color: '#00ffaa', marginTop: 15, textAlign: 'center' },

  balanceActions: { flexDirection: 'row', justifyContent: 'center', marginTop: 20, gap: 10 },
  addMoneyBtn: { backgroundColor: 'rgba(0, 255, 65, 0.2)', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: '#00ff41' },
  addMoneyText: { color: '#00ff41', fontWeight: '600', fontSize: 14 },
  moreActionsBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  moreActionsText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },

  limitsContainer: { backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 16, padding: 15, borderWidth: 1, borderColor: 'rgba(0, 255, 65, 0.2)', marginTop: 20 },
  limitRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  limitLabel: { fontSize: 14, color: '#aaa' },
  limitValue: { fontSize: 14, fontWeight: '600' },

  graphCard: { backgroundColor: 'rgba(0,255,65,0.08)', borderRadius: 20, padding: 20, width: width - 60, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(0,255,65,0.3)', marginBottom: 30 },
  graphLabel: { color: '#00ff88', marginTop: 12, fontSize: 14, fontWeight: '600' },

  transferBtn: { backgroundColor: '#00ff41', paddingVertical: 18, paddingHorizontal: 40, borderRadius: 40, alignItems: 'center', marginBottom: 40, shadowColor: '#00ff41', shadowOpacity: 0.9, shadowRadius: 20, elevation: 15 },
  transferText: { color: '#000', fontSize: 20, fontWeight: '800' },

  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff', marginBottom: 15, marginTop: 10 },

  txRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)', padding: 16, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  txIconContainer: { marginRight: 12 },
  txIcon: { fontSize: 24 },
  txDetails: { flex: 1 },
  txName: { fontSize: 16, color: '#fff', fontWeight: '600' },
  txDate: { fontSize: 13, color: '#888', marginTop: 4 },
  highValueBadge: { color: '#ff9900', fontSize: 11, fontWeight: 'bold', marginTop: 4, backgroundColor: 'rgba(255,153,0,0.1)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, alignSelf: 'flex-start' },
  txNote: { fontSize: 12, color: '#aaa', marginTop: 4, fontStyle: 'italic' },
  txAmount: { fontSize: 18, fontWeight: 'bold' },

  noDataContainer: { alignItems: 'center', paddingVertical: 40 },
  noDataText: { color: '#888', fontSize: 16, textAlign: 'center', marginTop: 20, fontStyle: 'italic' },
  noDataSubtext: { color: '#666', fontSize: 14, textAlign: 'center', marginTop: 5 },

  historyRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)', padding: 18, borderRadius: 16, marginBottom: 14, borderWidth: 1, borderColor: 'rgba(0,255,65,0.2)' },
  historyIconContainer: { marginRight: 12 },
  historyIcon: { fontSize: 20 },
  historyName: { fontSize: 17, color: '#fff', fontWeight: '600' },
  historyDate: { fontSize: 13, color: '#888', marginTop: 4 },
  historyNote: { fontSize: 13, color: '#00ff88', marginTop: 6, fontStyle: 'italic' },
  historyAccount: { fontSize: 12, color: '#00ccff', marginTop: 4 },
  historyAmount: { fontSize: 19, fontWeight: 'bold' },

  navbar: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.95)', paddingVertical: 12, paddingBottom: Platform.OS === 'ios' ? 30 : 12, borderTopWidth: 1, borderTopColor: '#00ff41', justifyContent: 'space-around' },
  navBtn: { alignItems: 'center', flex: 1 },
  navIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.1)', justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
  activeNavIcon: { backgroundColor: 'rgba(0,255,65,0.3)', borderWidth: 2, borderColor: '#00ff41' },
  navIconText: { fontSize: 28 },
  navText: { fontSize: 12, color: '#aaa', fontWeight: '600' },
  activeNavText: { color: '#00ff41' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: '#0a1a2f', borderRadius: 28, padding: 32, width: width - 60, maxWidth: 500, borderWidth: 2, borderColor: '#00ff41', shadowColor: '#00ff41', shadowOpacity: 0.9, shadowRadius: 30, elevation: 20 },
  modalTitle: { fontSize: 30, fontWeight: '900', color: '#00ff41', textAlign: 'center', marginBottom: 20 },

  accountBox: { backgroundColor: 'rgba(0, 255, 65, 0.15)', padding: 18, borderRadius: 16, marginBottom: 20, borderWidth: 1, borderColor: '#00ff41' },
  accountBoxLabel: { color: '#00ff88', fontSize: 14, marginBottom: 8 },
  accountBoxName: { color: '#fff', fontSize: 18, fontWeight: '700' },
  accountBoxEmail: { color: '#00ffaa', fontSize: 14, marginTop: 4 },
  accountBoxNumber: { color: '#00ff41', fontSize: 16, marginTop: 4 },
  accountBoxBalance: { color: '#00ffaa', fontSize: 15, marginTop: 6 },

  hopsInfoContainer: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: 'rgba(0,255,65,0.3)' },
  hopsInfoLabel: { color: '#00ffaa', fontSize: 13, marginBottom: 4 },
  hopsInfoValue: { color: '#00ff41', fontSize: 14, fontWeight: 'bold' },
  hopsWarning: { color: '#ff9900', fontSize: 12, marginTop: 6, fontStyle: 'italic' },
  hopsError: { color: '#ff4444', fontSize: 12, marginTop: 6, fontWeight: 'bold' },

  toLabel: { color: '#aaa', fontSize: 14, marginBottom: 8, marginTop: 10 },
  modalInput: { backgroundColor: 'rgba(255,255,255,0.08)', color: '#fff', padding: 18, borderRadius: 16, marginBottom: 16, fontSize: 16, borderWidth: 1, borderColor: '#00ff41' },

  nextBtn: { backgroundColor: '#00ff41', paddingVertical: 18, borderRadius: 30, alignItems: 'center', marginVertical: 20 },
  nextBtnText: { color: '#000', fontSize: 18, fontWeight: '800' },
  disabledBtn: { opacity: 0.6 },

  confirmSection: { marginBottom: 20 },
  confirmSectionTitle: { color: '#00ff88', fontSize: 15, marginBottom: 6 },
  confirmValue: { color: '#fff', fontSize: 16, fontWeight: '600' },
  confirmAmount: { color: '#00ff41', fontSize: 28, fontWeight: '900' },
  confirmNote: { color: '#00ccff', fontStyle: 'italic', marginTop: 8 },

  pinInput: { backgroundColor: 'rgba(255,255,255,0.08)', color: '#fff', padding: 18, borderRadius: 16, fontSize: 32, textAlign: 'center', letterSpacing: 20, borderWidth: 1, borderColor: '#00ff41', marginBottom: 20 },
  pinHint: { color: '#888', textAlign: 'center', fontSize: 14, marginBottom: 10, fontStyle: 'italic' },

  backText: { color: '#00ccff', textAlign: 'center', fontSize: 16, marginTop: 10 },
  cancelText: { color: '#ff6b6b', textAlign: 'center', fontSize: 16, marginTop: 20 },

  successContainer: { alignItems: 'center', paddingVertical: 40 },
  successCheck: { fontSize: 100, color: '#00ff41', marginBottom: 20 },
  successTitle: { fontSize: 28, fontWeight: '900', color: '#00ff41', marginBottom: 10 },
  successAmount: { fontSize: 36, fontWeight: '900', color: '#fff' },
  successText: { color: '#00ffaa', fontSize: 18, marginTop: 10 },
  hopsUpdatedText: { color: '#ff9900', fontSize: 14, marginTop: 8, fontWeight: 'bold' },
  successSubtext: { color: '#888', fontSize: 14, marginTop: 5 },

  profileScrollContent: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 20 },
  profileInfo: { width: '100%', marginBottom: 30 },
  profileHeader: { alignItems: 'center', marginBottom: 30 },
  profileAvatar: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#00ff41', justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: '#00ff88' },
  profileAvatarText: { fontSize: 48, fontWeight: 'bold', color: '#000' },
  profileUserName: { fontSize: 24, color: '#fff', fontWeight: 'bold', marginTop: 10 },
  profileUserEmail: { fontSize: 16, color: '#aaa', marginTop: 5 },
  profileSection: { marginBottom: 20, paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' },
  balanceSection: { backgroundColor: 'rgba(0,255,65,0.1)', padding: 15, borderRadius: 12, borderWidth: 1, borderColor: '#00ff41' },
  limitsSection: { backgroundColor: 'rgba(0,0,0,0.2)', padding: 15, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(0,255,65,0.3)' },
  profileLabel: { color: '#aaa', fontSize: 14, marginBottom: 8 },
  profileValue: { color: '#fff', fontSize: 18, fontWeight: '600' },
  profileValueHighlight: { color: '#00ff41', fontSize: 18, fontWeight: '700', letterSpacing: 2 },
  profileAmount: { color: '#00ff41', fontSize: 32, fontWeight: '900', marginTop: 6 },
  profileLimitRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  profileLimitLabel: { color: '#aaa', fontSize: 14 },
  profileLimitValue: { color: '#00ff41', fontSize: 14, fontWeight: '600' },
  profileApiEndpoint: { color: '#00aaff', fontSize: 12, marginTop: 4, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  profileStatsContainer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 },
  profileStatBox: { flex: 1, backgroundColor: 'rgba(255,255,255,0.05)', padding: 15, borderRadius: 12, marginHorizontal: 5, borderWidth: 1, borderColor: 'rgba(0,255,65,0.2)' },
  profileStatLabel: { color: '#888', fontSize: 12, marginBottom: 8 },
  profileStatValue: { color: '#00ff41', fontSize: 18, fontWeight: '700' },
  loadingProfileContainer: { alignItems: 'center', paddingVertical: 40 },
  loadingProfileText: { color: '#888', fontSize: 16, marginTop: 20 },
  closeBtn: { backgroundColor: '#00ff41', paddingVertical: 16, borderRadius: 30, alignItems: 'center', marginTop: 10 },
  closeBtnText: { color: '#000', fontSize: 18, fontWeight: '700' },

  quickActionsOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center' },
  quickActionsContent: { backgroundColor: '#0a1a2f', borderRadius: 28, padding: 30, width: width - 60, maxWidth: 500, borderWidth: 2, borderColor: '#00ff41', shadowColor: '#00ff41', shadowOpacity: 0.9, shadowRadius: 30, elevation: 20 },
  quickActionsTitle: { fontSize: 28, fontWeight: '900', color: '#00ff41', textAlign: 'center', marginBottom: 30 },
  quickActionsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 30 },
  quickActionBtn: { alignItems: 'center', width: '48%', marginBottom: 20 },
  quickActionIcon: { width: 70, height: 70, borderRadius: 35, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  quickActionIconText: { fontSize: 32 },
  quickActionTitle: { color: '#fff', fontSize: 14, fontWeight: '600', textAlign: 'center' },
  quickActionsClose: { backgroundColor: 'rgba(255,255,255,0.1)', paddingVertical: 15, borderRadius: 25, alignItems: 'center', borderWidth: 1, borderColor: '#00ff41' },
  quickActionsCloseText: { color: '#00ff41', fontSize: 16, fontWeight: '600' },
});

export default CustomerDashboard;