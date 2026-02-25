import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} /> 
      <Stack.Screen name="AdminLogin" options={{ headerShown: false }} /> 
      <Stack.Screen name="AdminDashboard" options={{ headerShown: false }} /> 
      <Stack.Screen name="RoleSelection" options={{ headerShown: false }} /> 
      <Stack.Screen name="CustomerRegister" options={{ headerShown: false }} /> 
      <Stack.Screen name="CustomerLogin" options={{ headerShown: false }} /> 
      <Stack.Screen name="CustomerDashboard" options={{ headerShown: false }} />



    </Stack>
  );
}
