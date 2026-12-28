import 'dart:async';
import 'package:flutter/material.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_messaging/firebase_messaging.dart';

import 'screens/dashboard_screen.dart';
import 'screens/wash_entry_screen.dart';
import 'screens/vehicles_screen.dart';
import 'screens/cashflow_screen.dart';
import 'screens/reports_screen.dart';
import 'screens/carpet_jobs_screen.dart';
import 'screens/carpet_book_screen.dart';
import 'screens/inbox_screen.dart';
import 'screens/admin_screen.dart';
import 'screens/tenants_screen.dart';
import 'screens/whatsapp_settings_screen.dart';
import 'utils.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp(
    options: const FirebaseOptions(
      apiKey: String.fromEnvironment('FIREBASE_API_KEY'),
      appId: String.fromEnvironment('FIREBASE_APP_ID'),
      messagingSenderId: String.fromEnvironment('FIREBASE_MESSAGING_SENDER_ID'),
      projectId: String.fromEnvironment('FIREBASE_PROJECT_ID'),
      authDomain: String.fromEnvironment('FIREBASE_AUTH_DOMAIN'),
      storageBucket: String.fromEnvironment('FIREBASE_STORAGE_BUCKET'),
    ),
  );
  runApp(const CarWashApp());
}

class CarWashApp extends StatelessWidget {
  const CarWashApp({super.key});
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'CarWash & Carpet',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF0F766E)),
        useMaterial3: true,
        scaffoldBackgroundColor: const Color(0xFFF3F6F8),
      ),
      home: const AuthGate(),
    );
  }
}

class AuthGate extends StatelessWidget {
  const AuthGate({super.key});
  @override
  Widget build(BuildContext context) {
    return StreamBuilder<User?>(
      stream: FirebaseAuth.instance.authStateChanges(),
      builder: (context, snap) {
        if (snap.connectionState == ConnectionState.waiting) {
          return const Scaffold(body: Center(child: CircularProgressIndicator()));
        }
        if (snap.data == null) return const LoginScreen();
        return HomeShell(user: snap.data!);
      },
    );
  }
}

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});
  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final userCtrl = TextEditingController(text: 'admin');
  final passCtrl = TextEditingController(text: '123456');
  String? error;
  bool busy = false;

  Future<void> login() async {
    setState(() {
      busy = true;
      error = null;
    });
    try {
      final email = normalizeEmail(userCtrl.text);
      final fallbackRole = roleForEmail(email);
      final tenant = tenantForEmail(email);
      final module = moduleForEmail(email);
      try {
        await FirebaseAuth.instance.signInWithEmailAndPassword(email: email, password: passCtrl.text);
      } on FirebaseAuthException catch (e) {
        if (['user-not-found', 'invalid-credential', 'wrong-password'].contains(e.code)) {
          final cred = await FirebaseAuth.instance.createUserWithEmailAndPassword(email: email, password: passCtrl.text);
          await FirebaseFirestore.instance.collection('users').doc(cred.user!.uid).set({
            'email': email,
            'role': fallbackRole,
            'tenant': tenant,
            'activeModule': module,
            'createdAt': DateTime.now().millisecondsSinceEpoch,
          }, SetOptions(merge: true));
          if (tenant != null) {
            await FirebaseFirestore.instance.collection('tenants').doc(tenant['id']!).set({
              'name': tenant['name'],
              'activeModule': module,
              'status': 'active',
              'adminEmail': email,
            }, SetOptions(merge: true));
          }
        } else {
          rethrow;
        }
      }
      final u = FirebaseAuth.instance.currentUser;
      if (u != null) {
        await FirebaseFirestore.instance.collection('users').doc(u.uid).set({
          'email': email,
          'role': fallbackRole,
          if (tenant != null) 'tenant': tenant,
          if (module != null) 'activeModule': module,
          'updatedAt': DateTime.now().millisecondsSinceEpoch,
        }, SetOptions(merge: true));
      }
    } catch (e) {
      setState(() { error = e.toString(); });
    } finally {
      if (mounted) setState(() { busy = false; });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text('CarWash & Carpet Cleaning', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 8),
                    const Text('Sign in with Firebase'),
                    const SizedBox(height: 16),
                    TextField(controller: userCtrl, decoration: const InputDecoration(labelText: 'User / Email', border: OutlineInputBorder())),
                    const SizedBox(height: 12),
                    TextField(controller: passCtrl, obscureText: true, onSubmitted: (_) => login(), decoration: const InputDecoration(labelText: 'Password', border: OutlineInputBorder())),
                    if (error != null) Padding(padding: const EdgeInsets.only(top: 10), child: Text(error!, style: const TextStyle(color: Colors.red))),
                    const SizedBox(height: 16),
                    FilledButton(onPressed: busy ? null : login, child: Text(busy ? 'Signing in...' : 'Sign In')),
                    const SizedBox(height: 12),
                    const Text('Demo: admin/123456 | cashier/100000 | carwash/123456 | carpet/123456 | homeowner/123456', style: TextStyle(fontSize: 12)),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class HomeShell extends StatefulWidget {
  final User user;
  const HomeShell({super.key, required this.user});
  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int index = 0;
  String role = 'user';
  String? activeModule;
  String? tenantName;
  bool isSuperAdmin = false;
  StreamSubscription<RemoteMessage>? _messageSub;

  @override
  void initState() {
    super.initState();
    _loadProfile();
    _setupMessaging();
  }

  @override
  void dispose() {
    _messageSub?.cancel();
    super.dispose();
  }

  Future<void> _setupMessaging() async {
    try {
      final messaging = FirebaseMessaging.instance;
      final settings = await messaging.requestPermission(alert: true, badge: true, sound: true);
      if (settings.authorizationStatus == AuthorizationStatus.denied) return;
      final token = await messaging.getToken();
      if (token != null && mounted) {
        await FirebaseFirestore.instance.collection('users').doc(widget.user.uid).collection('fcmTokens').doc(token).set({
          'token': token,
          'uid': widget.user.uid,
          'platform': Theme.of(context).platform == TargetPlatform.iOS ? 'ios' : 'android',
          'updatedAt': DateTime.now().toIso8601String(),
        }, SetOptions(merge: true));
      }
      _messageSub = FirebaseMessaging.onMessage.listen((RemoteMessage msg) {
        if (!mounted) return;
        final title = msg.notification?.title ?? 'CarWash';
        final body = msg.notification?.body ?? '';
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$title: $body')));
      });
      FirebaseMessaging.onMessageOpenedApp.listen((_) {
        if (mounted && activeModule != 'carwash') setState(() => index = 7);
      });
    } catch (_) {
      // Messaging unavailable on this device/emulator; Firestore inbox still works.
    }
  }

  Future<void> _loadProfile() async {
    final email = widget.user.email ?? '';
    final fallbackRole = roleForEmail(email);
    try {
      final snap = await FirebaseFirestore.instance.collection('users').doc(widget.user.uid).get();
      final data = snap.data() ?? {};
      if (!mounted) return;
      setState(() {
        role = (data['role'] as String?) ?? fallbackRole;
        activeModule = (data['activeModule'] as String?) ?? moduleForEmail(email);
        isSuperAdmin = role == 'super_admin';
        tenantName = (data['tenant'] as Map?)?['name'] as String? ?? tenantForEmail(email)?['name'];
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        role = fallbackRole;
        activeModule = moduleForEmail(email);
        tenantName = tenantForEmail(email)?['name'];
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final isCustomer = role == 'customer' || role == 'home_owner';
    final pages = <Widget>[
      if (activeModule != 'carpet') const DashboardScreen(),
      if (activeModule != 'carpet') const WashEntryScreen(),
      if (activeModule != 'carpet') const VehiclesScreen(),
      if (activeModule != 'carpet') const CashflowScreen(),
      if (activeModule != 'carpet') const ReportsScreen(),
      if (activeModule != 'carwash') const CarpetJobsScreen(),
      if (activeModule != 'carwash') const CarpetBookScreen(),
      if (activeModule != 'carwash') const InboxScreen(),
      if (isSuperAdmin) const TenantsScreen(),
      if (role != 'cashier' && !isCustomer) const AdminScreen(),
      if (isSuperAdmin) WhatsAppSettingsScreen(user: widget.user),
    ];
    final items = <BottomNavigationBarItem>[
      if (activeModule != 'carpet') const BottomNavigationBarItem(icon: Icon(Icons.dashboard), label: 'Home'),
      if (activeModule != 'carpet') const BottomNavigationBarItem(icon: Icon(Icons.local_car_wash), label: 'Wash'),
      if (activeModule != 'carpet') const BottomNavigationBarItem(icon: Icon(Icons.directions_car), label: 'Vehicles'),
      if (activeModule != 'carpet') const BottomNavigationBarItem(icon: Icon(Icons.payments), label: 'Cashflow'),
      if (activeModule != 'carpet') const BottomNavigationBarItem(icon: Icon(Icons.bar_chart), label: 'Reports'),
      if (activeModule != 'carwash') const BottomNavigationBarItem(icon: Icon(Icons.cleaning_services), label: 'Carpets'),
      if (activeModule != 'carwash') const BottomNavigationBarItem(icon: Icon(Icons.add_box), label: 'Book'),
      if (activeModule != 'carwash') const BottomNavigationBarItem(icon: Icon(Icons.inbox), label: 'Inbox'),
      if (isSuperAdmin) const BottomNavigationBarItem(icon: Icon(Icons.apartment), label: 'Tenants'),
      if (isSuperAdmin) const BottomNavigationBarItem(icon: Icon(Icons.message), label: 'WhatsApp'),
      if (role != 'cashier' && !isCustomer) const BottomNavigationBarItem(icon: Icon(Icons.admin_panel_settings), label: 'Admin'),
    ];
    final safeIndex = pages.isEmpty ? 0 : (index >= pages.length ? 0 : index);
    return Scaffold(
      appBar: AppBar(
        title: Text(isCustomer ? 'Customer Portal' : tenantName ?? 'CarWash'),
        actions: [
          if (tenantName != null) Padding(padding: const EdgeInsets.symmetric(horizontal: 6), child: Center(child: Text(tenantName!, style: const TextStyle(fontSize: 11)))),
          Padding(padding: const EdgeInsets.symmetric(horizontal: 6), child: Center(child: Text(role, style: const TextStyle(fontSize: 11)))),
          IconButton(onPressed: () => FirebaseAuth.instance.signOut(), icon: const Icon(Icons.logout)),
        ],
      ),
      body: SafeArea(child: pages.isEmpty ? const Center(child: Text('No modules assigned')) : pages[safeIndex]),
      bottomNavigationBar: items.length > 1
          ? BottomNavigationBar(currentIndex: safeIndex, type: BottomNavigationBarType.fixed, onTap: (i) => setState(() => index = i), items: items)
          : null,
    );
  }
}
