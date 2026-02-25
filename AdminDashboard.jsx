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
  FlatList,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

const { width, height } = Dimensions.get('window');

const AdminDashboard = () => {
  const router = useRouter();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(50)).current;
  const pulseScale = useRef(new Animated.Value(1)).current;

  const dataAnims = useRef(Array.from({ length: 4 }, () => new Animated.Value(-width))).current;

  const particleAnims = useRef(Array.from({ length: 8 }, () => ({
    x: new Animated.Value(Math.random() * width),
    y: new Animated.Value(Math.random() * height),
    opacity: new Animated.Value(Math.random() * 0.4 + 0.1),
    scale: new Animated.Value(Math.random() * 0.5 + 0.3),
  }))).current;

  const [transactions, setTransactions] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [liveStats, setLiveStats] = useState({
    totalVolume: 0,
    suspicious: 0,
    customers: 0,
    transactionsToday: 0,
  });

  const [liveData, setLiveData] = useState([35, 60, 45, 80, 55, 90, 70]);

  const API_BASE_URL = 'http://10.74.195.137:2021/api';

  // Fetch all customers
  const fetchCustomers = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/auth/users`, { timeout: 15000 });
      console.log('Customers API Response:', response.data);

      if (response.data && Array.isArray(response.data)) {
        setCustomers(response.data);
        setLiveStats(prev => ({ ...prev, customers: response.data.length }));
      } else {
        setCustomers([]);
      }
    } catch (error) {
      console.log('Error fetching customers:', error);
      Alert.alert('Error', 'Failed to load customers');
      setCustomers([]);
    }
  };

  // Fetch all transactions
  const fetchTransactions = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/transactions/all`, { timeout: 15000 });
      console.log('Transactions API Response:', response.data);

      if (response.data && Array.isArray(response.data)) {
        const sortedTx = response.data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setTransactions(sortedTx);

        const highValueTx = sortedTx.filter(tx => tx.amount > 100000);
        const totalVol = sortedTx.reduce((sum, tx) => sum + (tx.amount || 0), 0);

        setLiveStats(prev => ({
          ...prev,
          transactionsToday: sortedTx.length,
          suspicious: highValueTx.length,
          totalVolume: totalVol,
        }));
      } else {
        setTransactions([]);
      }
    } catch (error) {
      console.log('Error fetching transactions:', error);
      Alert.alert('Error', 'Failed to load transactions');
      setTransactions([]);
    }
  };

  const loadData = async () => {
    setLoading(true);
    await Promise.all([fetchCustomers(), fetchTransactions()]);
    setLoading(false);
  };

  useEffect(() => {
    loadData();

    // Animations
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
      Animated.timing(slideUp, { toValue: 0, duration: 1500, easing: Easing.out(Easing.ease), useNativeDriver: true }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseScale, { toValue: 1.02, duration: 1200, useNativeDriver: true }),
        Animated.timing(pulseScale, { toValue: 1, duration: 1200, useNativeDriver: true }),
      ])
    ).start();

    dataAnims.forEach((anim, index) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, {
            toValue: width + 200,
            duration: 4000 + index * 800,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
          Animated.timing(anim, { toValue: -width - 200, duration: 0, useNativeDriver: true }),
        ])
      ).start();
    });

    particleAnims.forEach(({ x, y, opacity, scale }) => {
      Animated.loop(
        Animated.parallel([
          Animated.timing(x, { toValue: Math.random() * width, duration: 8000, easing: Easing.linear, useNativeDriver: true }),
          Animated.timing(y, { toValue: Math.random() * height, duration: 10000, easing: Easing.linear, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: Math.random() * 0.6 + 0.2, duration: 3000, useNativeDriver: true }),
          Animated.timing(scale, { toValue: Math.random() * 0.4 + 0.4, duration: 1800, useNativeDriver: true }),
        ])
      ).start();
    });

    const interval = setInterval(() => {
      setLiveData(prev => prev.map(val => Math.max(15, Math.min(95, val + (Math.random() - 0.5) * 20))));
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const getPath = () => {
    const step = (width - 80) / (liveData.length - 1);
    let path = `M10,${120 - liveData[0]}`;
    liveData.forEach((val, i) => {
      if (i > 0) path += ` L${10 + i * step},${120 - val}`;
    });
    return path;
  };

  const getRiskColor = (amount) => {
    if (amount > 500000) return '#ff0040';
    if (amount > 100000) return '#ffaa00';
    if (amount > 50000) return '#ffdd00';
    return '#00ff41';
  };

  const renderStatCard = (title, value, color, subtitle) => (
    <Animated.View style={[styles.statCard, { transform: [{ scale: pulseScale }] }]}>
      <Text style={styles.statTitle}>{title}</Text>
      <Text style={[styles.statValue, { color }]}>{typeof value === 'number' ? value.toLocaleString('en-IN') : value}</Text>
      <Text style={styles.statSubtitle}>{subtitle}</Text>
    </Animated.View>
  );

  const renderTransaction = ({ item }) => (
    <View style={styles.transactionRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.txAmount}>₹{parseFloat(item.amount || 0).toLocaleString('en-IN')}</Text>
        <Text style={styles.txFrom}>
          {item.senderName || item.senderEmail || 'Unknown'} → {item.receiverName || item.receiverAccountNumber || 'Unknown'}
        </Text>
      </View>
      <View style={styles.txRiskContainer}>
        <Text style={[styles.txRisk, { color: getRiskColor(item.amount) }]}>
          {item.amount > 500000 ? 'CRITICAL' : item.amount > 100000 ? 'HIGH' : item.amount > 50000 ? 'MEDIUM' : 'LOW'}
        </Text>
        <Text style={styles.txTime}>
          {item.createdAt ? new Date(item.createdAt).toLocaleString('en-IN', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }) : 'Unknown'}
        </Text>
      </View>
    </View>
  );

  const renderCustomer = ({ item }) => (
    <View style={styles.customerRow}>
      <Text style={styles.customerName}>{item.fullName || item.name || item.username || 'Unknown User'}</Text>
      <Text style={styles.customerEmail}>{item.email || 'No email'}</Text>
   
    </View>
  );

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.multiRemove(['adminToken', 'adminEmail', 'isAdminLoggedIn']);
              router.replace('/AdminLogin');
            } catch (error) {
              Alert.alert('Error', 'Failed to logout');
            }
          },
        },
      ]
    );
  };

  const NavbarButton = ({ title, icon, active, onPress }) => (
    <TouchableOpacity style={styles.navbarBtn} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.navbarIcon, active && styles.activeIcon]}>
        <Text style={styles.navbarIconText}>{icon}</Text>
      </View>
      <Text style={[styles.navbarText, active && { color: '#00ff41' }]}>{title}</Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={['#001f3f', '#003300', '#0a0a0a']} style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#00ff41" />
          <Text style={styles.loadingText}>Loading Admin Dashboard...</Text>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  // Header component (stats + graph) - always visible
  const HeaderComponent = () => (
    <>
      <Animated.View style={[styles.header, { opacity: fadeAnim, transform: [{ translateY: slideUp }] }]}>
        <Text style={styles.headerTitle}>Admin Control Center</Text>
        <Text style={styles.headerSubtitle}>Live Monitoring Dashboard</Text>
      </Animated.View>

      <View style={styles.statsRow}>
        {renderStatCard('Total Volume', `₹${liveStats.totalVolume.toLocaleString('en-IN')}`, '#00ff41', 'All Time')}
        {renderStatCard('High-Value Tx', liveStats.suspicious, '#ffaa00', 'Flagged')}
        {renderStatCard('Total Customers', liveStats.customers, '#00ccff', 'Registered')}
        {renderStatCard('Total Transactions', liveStats.transactionsToday, '#ff6b6b', 'All Time')}
      </View>

      <View style={styles.graphCard}>
        <Svg height="140" width={width - 40}>
          <Path d={getPath()} stroke="#00ff41" strokeWidth={3} fill="none" />
          {liveData.map((val, i) => (
            <Circle key={i} cx={10 + i * ((width - 80) / (liveData.length - 1))} cy={120 - val} r={5} fill="#00ff41" />
          ))}
        </Svg>
        <Text style={styles.graphLabel}>Real-time Activity Score</Text>
      </View>
    </>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#001f3f', '#003300', '#0a0a0a', '#000']} style={styles.background}>
        {/* Particles & Flowing Data */}
        {particleAnims.map(({ x, y, opacity, scale }, index) => (
          <Animated.View
            key={index}
            style={[styles.particle, { transform: [{ translateX: x }, { translateY: y }, { scale }], opacity }]}
          />
        ))}
        {['TXN:LIVE', 'AML:ACTIVE', 'USERS:ONLINE', 'MONITORING:ON'].map((data, index) => (
          <Animated.Text
            key={data}
            style={[styles.flowingData, { transform: [{ translateX: dataAnims[index] }], top: 80 + index * 60 }]}
          >
            {data}
          </Animated.Text>
        ))}

        {/* Main Content - Now using FlatList per tab to avoid nesting error */}
        {activeTab === 'overview' && (
          <FlatList
            data={transactions.slice(0, 10)}
            renderItem={renderTransaction}
            keyExtractor={(item) => item._id?.toString() || Math.random().toString()}
            ListHeaderComponent={<HeaderComponent />}
            ListHeaderComponentStyle={{ marginBottom: 20 }}
            ListEmptyComponent={<Text style={styles.emptyText}>No transactions found</Text>}
            contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
          />
        )}

        {activeTab === 'customers' && (
          <FlatList
            data={customers}
            renderItem={renderCustomer}
            keyExtractor={(item) => item._id?.toString() || item.email}
            ListHeaderComponent={<HeaderComponent />}
            ListHeaderComponentStyle={{ marginBottom: 20 }}
            ListEmptyComponent={<Text style={styles.emptyText}>No customers registered</Text>}
            contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
          />
        )}

        {activeTab === 'transactions' && (
          <FlatList
            data={transactions}
            renderItem={renderTransaction}
            keyExtractor={(item) => item._id?.toString() || Math.random().toString()}
            ListHeaderComponent={<HeaderComponent />}
            ListHeaderComponentStyle={{ marginBottom: 20 }}
            ListEmptyComponent={<Text style={styles.emptyText}>No transactions</Text>}
            contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
          />
        )}

        {activeTab === 'profile' && (
          <FlatList
            data={[{ key: 'profile' }]} // Dummy data to enable FlatList scrolling
            renderItem={() => (
              <View style={styles.profileContainer}>
                <View style={styles.profileCard}>
                  <Text style={styles.profileTitle}>Admin Profile</Text>
                  <View style={styles.profileItem}>
                    <Text style={styles.profileLabel}>Name:</Text>
                    <Text style={styles.profileValue}>System Administrator</Text>
                  </View>
                  <View style={styles.profileItem}>
                    <Text style={styles.profileLabel}>Email:</Text>
                    <Text style={styles.profileValue}>admin@bankapp.com</Text>
                  </View>
                  <View style={styles.profileItem}>
                    <Text style={styles.profileLabel}>Role:</Text>
                    <Text style={styles.profileValue}>Full Access Administrator</Text>
                  </View>
                  <View style={styles.profileItem}>
                    <Text style={styles.profileLabel}>Status:</Text>
                    <Text style={styles.profileValueActive}>Active</Text>
                  </View>

                  <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                    <Text style={styles.logoutButtonText}>Logout</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
            keyExtractor={() => 'profile'}
            ListHeaderComponent={<HeaderComponent />}
            ListHeaderComponentStyle={{ marginBottom: 20 }}
            contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
          />
        )}

        {/* Bottom Navbar */}
        <Animated.View style={[styles.navbar, { opacity: fadeAnim }]}>
          <NavbarButton title="Overview" icon="📊" active={activeTab === 'overview'} onPress={() => setActiveTab('overview')} />
          <NavbarButton title="Customers" icon="👥" active={activeTab === 'customers'} onPress={() => setActiveTab('customers')} />
          <NavbarButton title="Transactions" icon="💰" active={activeTab === 'transactions'} onPress={() => setActiveTab('transactions')} />
          <NavbarButton title="Profile" icon="👤" active={activeTab === 'profile'} onPress={() => setActiveTab('profile')} />
        </Animated.View>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  background: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: '#00ff41', fontSize: 18, marginTop: 20 },
  emptyText: { color: '#888', textAlign: 'center', padding: 30, fontSize: 16 },
  particle: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00ff41',
    shadowColor: '#00ff41',
    shadowOpacity: 0.7,
    shadowRadius: 10,
  },
  flowingData: {
    position: 'absolute',
    fontSize: 16,
    color: '#00ff41',
    opacity: 0.4,
    fontFamily: 'monospace',
    fontWeight: 'bold',
  },
  header: { alignItems: 'center', marginVertical: 20 },
  headerTitle: { fontSize: 32, fontWeight: 'bold', color: '#fff' },
  headerSubtitle: { fontSize: 16, color: '#00ff41', marginTop: 5 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap' },
  statCard: {
    width: (width - 60) / 2 - 10,
    backgroundColor: 'rgba(0,255,65,0.1)',
    borderRadius: 16,
    padding: 16,
    margin: 5,
    borderWidth: 1,
    borderColor: 'rgba(0,255,65,0.3)',
    alignItems: 'center',
  },
  statTitle: { fontSize: 12, color: '#aaa' },
  statValue: { fontSize: 22, fontWeight: 'bold', marginVertical: 8 },
  statSubtitle: { fontSize: 11, color: '#666' },
  graphCard: {
    backgroundColor: 'rgba(0,255,65,0.08)',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,255,65,0.3)',
  },
  graphLabel: { color: '#00ff41', marginTop: 10, fontSize: 14 },
  transactionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.05)',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  txAmount: { fontSize: 16, fontWeight: 'bold', color: '#fff' },
  txFrom: { fontSize: 13, color: '#aaa', marginTop: 4 },
  txRiskContainer: { alignItems: 'flex-end' },
  txRisk: { fontSize: 12, fontWeight: 'bold' },
  txTime: { fontSize: 11, color: '#666', marginTop: 4 },
  customerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(0,255,65,0.2)',
  },
  customerName: { color: '#fff', fontWeight: '600', flex: 1 },
  customerEmail: { color: '#aaa', fontSize: 13, flex: 1, marginLeft: 10 },
  customerStatus: { fontWeight: 'bold', fontSize: 14 },
  customerHops: { color: '#00ff41', fontSize: 12, fontWeight: '600' },
  profileContainer: { padding: 20, alignItems: 'center' },
  profileCard: {
    backgroundColor: 'rgba(0,255,65,0.1)',
    borderRadius: 20,
    padding: 30,
    width: '100%',
    borderWidth: 1,
    borderColor: '#00ff41',
    alignItems: 'center',
  },
  profileTitle: { fontSize: 28, fontWeight: 'bold', color: '#00ff41', marginBottom: 30 },
  profileItem: { width: '100%', marginBottom: 20 },
  profileLabel: { color: '#aaa', fontSize: 16 },
  profileValue: { color: '#fff', fontSize: 18, fontWeight: '600', marginTop: 5 },
  profileValueActive: { color: '#00ff41', fontSize: 18, fontWeight: '600', marginTop: 5 },
  logoutButton: {
    backgroundColor: '#ff4444',
    paddingHorizontal: 50,
    paddingVertical: 16,
    borderRadius: 30,
    marginTop: 40,
  },
  logoutButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  navbar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    backgroundColor: 'rgba(0,0,0,0.95)',
    borderTopWidth: 1,
    borderTopColor: '#00ff41',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  navbarBtn: { alignItems: 'center', flex: 1 },
  navbarIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  activeIcon: {
    backgroundColor: 'rgba(0,255,65,0.3)',
    borderWidth: 2,
    borderColor: '#00ff41',
  },
  navbarIconText: { fontSize: 24 },
  navbarText: { fontSize: 11, color: '#aaa', fontWeight: '600' },
});

export default AdminDashboard;