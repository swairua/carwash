import 'dart:async';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:intl/intl.dart';
import 'services/image_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp(
    options: const FirebaseOptions(
      apiKey: 'AIzaSyDtFAm6PVxB-ld9GO9onU44UfkNSHGHlxQ',
      appId: '1:154584450443:web:96ab823cc50f5e95e41b8e',
      messagingSenderId: '154584450443',
      projectId: 'timelog-b847f',
      authDomain: 'timelog-b847f.firebaseapp.com',
      storageBucket: 'timelog-b847f.firebasestorage.app',
    ),
  );
  runApp(const CarWashApp());
}

class CarWashApp extends StatelessWidget {
  const CarWashApp({super.key});
  @override Widget build(BuildContext context) {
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
  @override Widget build(BuildContext context) {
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

String normalizeEmail(String input) {
  final raw = input.trim().toLowerCase();
  if (raw.contains('@')) return raw;
  if (raw == 'admin') return 'admin@carwash.com';
  if (raw == 'cashier') return 'cashier@carwash.com';
  if (raw == 'homeowner' || raw == 'home_owner' || raw == 'customer') return 'homeowner@carwash.com';
  if (raw == 'carwash' || raw == 'carwashadmin') return 'carwash@carwash.com';
  if (raw == 'carpet' || raw == 'carpetadmin') return 'carpet@carwash.com';
  return '$raw@carwash.com';
}

String roleForEmail(String email) {
  if (email == 'admin@carwash.com') return 'super_admin';
  if (email == 'cashier@carwash.com') return 'cashier';
  if (email == 'homeowner@carwash.com') return 'customer';
  if (email == 'carwash@carwash.com' || email == 'carpet@carwash.com') return 'admin';
  return 'user';
}

String? moduleForEmail(String email) {
  if (email == 'carwash@carwash.com') return 'carwash';
  if (email == 'carpet@carwash.com') return 'carpet';
  return null;
}

Map<String, String>? tenantForEmail(String email) {
  if (email == 'carwash@carwash.com') return {'id': 'tenant_carwash', 'name': 'Car Wash Tenant'};
  if (email == 'carpet@carwash.com') return {'id': 'tenant_carpet', 'name': 'Carpet Tenant'};
  return null;
}

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});
  @override State<LoginScreen> createState() => _LoginScreenState();
}
class _LoginScreenState extends State<LoginScreen> {
  final userCtrl = TextEditingController(text: 'admin');
  final passCtrl = TextEditingController(text: '123456');
  String? error;
  bool busy = false;

  Future<void> login() async {
    setState(() { busy = true; error = null; });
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
              'name': tenant['name'], 'activeModule': module, 'status': 'active', 'adminEmail': email,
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

  @override Widget build(BuildContext context) {
    return Scaffold(body: Center(child: SingleChildScrollView(padding: const EdgeInsets.all(20), child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 420), child: Card(child: Padding(padding: const EdgeInsets.all(20), child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      const Text('?? CarWash & Carpet Cleaning', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
      const SizedBox(height: 8), const Text('Sign in with Firebase'),
      const SizedBox(height: 16),
      TextField(controller: userCtrl, decoration: const InputDecoration(labelText: 'User / Email', border: OutlineInputBorder())),
      const SizedBox(height: 12),
      TextField(controller: passCtrl, obscureText: true, onSubmitted: (_) => login(), decoration: const InputDecoration(labelText: 'Password', border: OutlineInputBorder())),
      if (error != null) Padding(padding: const EdgeInsets.only(top: 10), child: Text(error!, style: const TextStyle(color: Colors.red))),
      const SizedBox(height: 16),
      FilledButton(onPressed: busy ? null : login, child: Text(busy ? 'Signing in...' : 'Sign In')),
      const SizedBox(height: 12),
      const Text('Demo: admin/123456 � cashier/100000 � carwash/123456 � carpet/123456 � homeowner/123456', style: TextStyle(fontSize: 12)),
    ]))))));
  }
}

class HomeShell extends StatefulWidget {
  final User user;
  const HomeShell({super.key, required this.user});
  @override State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int index = 0;
  String role = 'user';
  String? activeModule;
  String? tenantName;
  bool isSuperAdmin = false;

  StreamSubscription<RemoteMessage>? _messageSub;

  @override void initState() { super.initState(); _loadProfile(); _setupMessaging(); }

  @override void dispose() { _messageSub?.cancel(); super.dispose(); }

  Future<void> _setupMessaging() async {
    try {
      final messaging = FirebaseMessaging.instance;
      final settings = await messaging.requestPermission(alert: true, badge: true, sound: true);
      if (settings.authorizationStatus == AuthorizationStatus.denied) return;
      final token = await messaging.getToken();
      if (token != null && mounted) {
        await FirebaseFirestore.instance
            .collection('users')
            .doc(widget.user.uid)
            .collection('fcmTokens')
            .doc(token)
            .set({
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
        if (mounted && activeModule != 'carwash') setState(() => index = 7); // Inbox tab
      });
    } catch (_) {
      // Messaging unavailable on this device/emulator; in-app Firestore inbox still works.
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
        // Check if super admin
        isSuperAdmin = role == 'super_admin';
        tenantName = (data['tenant'] as Map?)?['name'] as String? ?? tenantForEmail(email)?['name'];
      });
    } catch (_) {
      if (!mounted) return;
      setState(() { role = fallbackRole; activeModule = moduleForEmail(email); tenantName = tenantForEmail(email)?['name']; });
    }
  }

  @override Widget build(BuildContext context) {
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
      if (isSuperAdmin) const WhatsAppSettingsScreen(user: widget.user),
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

String roleForEmail(String email) {
  if (email == 'admin@carwash.com') return 'super_admin';
  if (email == 'cashier@carwash.com') return 'cashier';
  if (email == 'homeowner@carwash.com') return 'customer';
  if (email == 'carwash@carwash.com' || email == 'carpet@carwash.com') return 'admin';
  return 'user';
}

String? moduleForEmail(String email) {
  if (email == 'carwash@carwash.com') return 'carwash';
  if (email == 'carpet@carwash.com') return 'carpet';
  return null;
}

Map<String, String>? tenantForEmail(String email) {
  if (email == 'carwash@carwash.com') return {'id': 'tenant_carwash', 'name': 'Car Wash Tenant'};
  if (email == 'carpet@carwash.com') return {'id': 'tenant_carpet', 'name': 'Carpet Tenant'};
  return null;
}

Future<void> logHistory(String col, Map<String, dynamic> data) async {
  try {
    await FirebaseFirestore.instance.collection(col).add(data);
  } catch (_) {}
}

/// Reusable File + Camera image picker row with preview.
class ImagePickerRow extends StatelessWidget {
  final String? preview;
  final ValueChanged<String?> onPicked;
  const ImagePickerRow({super.key, required this.preview, required this.onPicked});

  Future<void> _pick(bool camera) async {
    final data = await pickCompressedImage(fromCamera: camera);
    if (data != null) onPicked(data);
  }

  @override Widget build(BuildContext context) {
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const Text('Photo', style: TextStyle(fontWeight: FontWeight.w600)),
      const SizedBox(height: 6),
      Wrap(spacing: 8, runSpacing: 8, children: [
        OutlinedButton.icon(onPressed: () => _pick(false), icon: const Icon(Icons.folder_open), label: const Text('Choose File')),
        OutlinedButton.icon(onPressed: () => _pick(true), icon: const Icon(Icons.camera_alt), label: const Text('Take Photo')),
        if (preview != null) TextButton(onPressed: () => onPicked(null), child: const Text('Remove')),
      ]),
      if (preview != null) Padding(padding: const EdgeInsets.only(top: 8), child: Image.network(preview!, height: 110, fit: BoxFit.cover)),
      const SizedBox(height: 8),
    ]);
  }
}

class DashboardScreen extends StatelessWidget { const DashboardScreen({super.key}); @override Widget build(BuildContext context) {
  final today = DateFormat('yyyy-MM-dd').format(DateTime.now());
  return StreamBuilder<DocumentSnapshot<Map<String,dynamic>>>(stream: FirebaseFirestore.instance.collection('appState').doc('carwash').snapshots(), builder:(context, snap) {
    final data = snap.data?.data() ?? {};
    final vehicles = Map<String,dynamic>.from(data['vehicles'] ?? {});
    final txs = List<Map<String,dynamic>>.from((data['cashflow']?['transactions'] ?? []).map((e)=>Map<String,dynamic>.from(e)));
    final todayTx = txs.where((t)=>t['date']==today);
    final income = todayTx.where((t)=>t['type']=='income').fold<double>(0,(s,t)=>s + (t['amount'] as num? ?? 0).toDouble());
    final expense = todayTx.where((t)=>t['type']=='expense').fold<double>(0,(s,t)=>s + (t['amount'] as num? ?? 0).toDouble());
    return ListView(padding: const EdgeInsets.all(16), children: [
      Text('Dashboard ($today)', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height: 12),
      Wrap(spacing: 12, runSpacing: 12, children: [_stat('Vehicles','${vehicles.length}'), _stat('Income','Ksh ${income.toStringAsFixed(2)}'), _stat('Expenses','Ksh ${expense.toStringAsFixed(2)}'), _stat('Net','Ksh ${(income-expense).toStringAsFixed(2)}')]),
      const SizedBox(height: 16), const Card(child: ListTile(leading: Icon(Icons.cloud_done), title: Text('Firebase connected'), subtitle: Text('Shared with web app.'))),
    ]);
  });
}
static Widget _stat(String label, String value) => SizedBox(width: 170, child: Card(child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(label, style: const TextStyle(color: Colors.grey)), const SizedBox(height: 6), Text(value, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold))]))));

}

class WashEntryScreen extends StatefulWidget { const WashEntryScreen({super.key}); @override State<WashEntryScreen> createState()=>_WashEntryScreenState; }
class _WashEntryScreenState extends State<WashEntryScreen> {
  final plate=TextEditingController(); final model=TextEditingController(); final amount=TextEditingController(); final refCtrl=TextEditingController();
  String service='Normal Wash'; String method='Cash'; String? image; String msg='';
  Future<void> save() async {
    if (plate.text.trim().isEmpty) return setState(()=>msg='Enter a number plate');
    final id = FirebaseFirestore.instance.collection('_').doc().id;
    final txId = FirebaseFirestore.instance.collection('_').doc().id;
    final now = DateFormat('yyyy-MM-dd').format(DateTime.now());
    final docRef = FirebaseFirestore.instance.collection('appState').doc('carwash');
    await FirebaseFirestore.instance.runTransaction((tx) async {
      final snap = await tx.get(docRef);
      final data = snap.data() ?? {};
      final vehicles = Map<String,dynamic>.from(data['vehicles'] ?? {});
      final cash = Map<String,dynamic>.from(data['cashflow'] ?? {});
      final txs = List<Map<String,dynamic>>.from((cash['transactions'] ?? []).map((e)=>Map<String,dynamic>.from(e)));
      final reports = Map<String,dynamic>.from(data['imagesReports'] ?? {});
      final pay = double.tryParse(amount.text) ?? 0;
      vehicles[id] = {'id':id,'plate':plate.text.trim(),'model':model.text.trim(),'type':model.text.trim(),'service':service,'lastWash':now,'payment':pay,'paymentMethod':method,'paymentReference':refCtrl.text.trim(),'transactionId':txId,'image':image};
      txs.add({'id':txId,'date':now,'type':'income','amount':pay,'description':'$service - ${model.text.trim()} ${plate.text.trim()}','category':'Wash Services','paymentMethod':method,'paymentReference':refCtrl.text.trim()});
      if (image != null) {
        reports[FirebaseFirestore.instance.collection('_').doc().id] = {'vehicleId':id,'plate':plate.text.trim(),'imageBase64':image,'capturedAt':now,'note':service};
      }
      tx.set(docRef, {'vehicles':vehicles,'cashflow':{'transactions':txs},'imagesReports':reports,'updatedAt':DateTime.now().millisecondsSinceEpoch}, SetOptions(merge:true));
    });
    // Append historical records for cross-session retrieval.
    logHistory('washHistory', {
      'vehicleId':id,'plate':plate.text.trim(),'model':model.text.trim(),'service':service,
      'lastWash':now,'payment':double.tryParse(amount.text) ?? 0,'paymentMethod':method,
      'paymentReference':refCtrl.text.trim(),'hasImage':image != null,'createdAt':DateTime.now().toIso8601String(),
    });
    logHistory('cashflowHistory', {
      'id':txId,'date':now,'type':'income','amount':double.tryParse(amount.text) ?? 0,
      'description':'$service - ${model.text.trim()} ${plate.text.trim()}','category':'Wash Services',
      'paymentMethod':method,'paymentReference':refCtrl.text.trim(),'createdAt':DateTime.now().toIso8601String(),
    });
    setState(()=>msg='Wash recorded for ${plate.text}');
    plate.clear(); model.clear(); amount.clear(); refCtrl.clear(); image=null;
  }
  @override Widget build(BuildContext context){
    return ListView(padding: const EdgeInsets.all(16), children:[
      Text('Wash Entry', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height:12),
      TextField(controller: plate, decoration: const InputDecoration(labelText:'Number Plate', border: OutlineInputBorder())), const SizedBox(height:8),
      TextField(controller: model, decoration: const InputDecoration(labelText:'Model', border: OutlineInputBorder())), const SizedBox(height:8),
      DropdownButtonFormField<String>(value: service, items: ['Normal Wash','Premium Wash','Interior Cleaning','Detailing'].map((e)=>DropdownMenuItem(value:e,child:Text(e))).toList(), onChanged:(v)=>setState(()=>service=v!), decoration: const InputDecoration(border: OutlineInputBorder())), const SizedBox(height:8),
      TextField(controller: amount, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText:'Payment (Ksh)', border: OutlineInputBorder())), const SizedBox(height:8),
      DropdownButtonFormField<String>(value: method, items: ['Cash','M-Pesa','Bank'].map((e)=>DropdownMenuItem(value:e,child:Text(e))).toList(), onChanged:(v)=>setState(()=>method=v!), decoration: const InputDecoration(labelText:'Mode of Payment', border: OutlineInputBorder())), const SizedBox(height:8),
      TextField(controller: refCtrl, decoration: const InputDecoration(labelText:'Payment Reference', border: OutlineInputBorder())), const SizedBox(height:12),
      ImagePickerRow(preview: image, onPicked: (v)=>setState(() => image = v)),
      FilledButton(onPressed: save, child: const Text('Record Wash')),
      if (msg.isNotEmpty) Padding(padding: const EdgeInsets.only(top:8), child: Text(msg, style: const TextStyle(color: Colors.green))),
    ]);
  }
}

class VehiclesScreen extends StatefulWidget { const VehiclesScreen({super.key}); @override State<VehiclesScreen> createState()=>_VehiclesScreenState; }
class _VehiclesScreenState extends State<VehiclesScreen> {
  final modelCtrl=TextEditingController(); final plateCtrl=TextEditingController(); String? image;
  Future<void> addVehicle() async {
    if (plateCtrl.text.trim().isEmpty) return;
    final id = FirebaseFirestore.instance.collection('_').doc().id;
    final docRef = FirebaseFirestore.instance.collection('appState').doc('carwash');
    await FirebaseFirestore.instance.runTransaction((tx) async {
      final snap = await tx.get(docRef);
      final vehicles = Map<String,dynamic>.from((snap.data() ?? {})['vehicles'] ?? {});
      vehicles[id] = {'id':id,'plate':plateCtrl.text.trim(),'model':modelCtrl.text.trim(),'image':image,'lastWash':DateFormat('yyyy-MM-dd').format(DateTime.now())};
      tx.set(docRef, {'vehicles':vehicles}, SetOptions(merge:true));
    });
    plateCtrl.clear(); modelCtrl.clear(); image=null;
  }
  @override Widget build(BuildContext context){
    return StreamBuilder<DocumentSnapshot<Map<String,dynamic>>>(stream: FirebaseFirestore.instance.collection('appState').doc('carwash').snapshots(), builder:(context,snap){
      final vehicles = Map<String,dynamic>.from(snap.data?.data()?['vehicles'] ?? {}).values.map((e)=>Map<String,dynamic>.from(e)).toList();
      return ListView(padding: const EdgeInsets.all(16), children:[
        Text('Vehicles', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height:12),
        Card(child: Padding(padding: const EdgeInsets.all(12), child: Column(children:[
          TextField(controller: modelCtrl, decoration: const InputDecoration(labelText:'Model')),
          TextField(controller: plateCtrl, decoration: const InputDecoration(labelText:'Number Plate')),
          const SizedBox(height:8),
          ImagePickerRow(preview: image, onPicked: (v)=>setState(()=>image=v)),
          FilledButton(onPressed: addVehicle, child: const Text('Add Vehicle')),
        ])),
      ]),
      const SizedBox(height:12),
      if (vehicles.isEmpty) const Card(child: ListTile(title: Text('No vehicles yet'))) else ...vehicles.map((v)=>Card(child: ListTile(
        leading: v['image'] != null ? Image.network(v['image'], width: 56, height: 56, fit: BoxFit.cover) : const Icon(Icons.directions_car),
        title: Text('${v['plate'] ?? ''} - ${v['model'] ?? ''}'),
        subtitle: Text('${v['service'] ?? ''} � ${v['lastWash'] ?? ''}\nKsh ${(v['payment'] ?? 0).toString()} (${v['paymentMethod'] ?? 'Cash'})'),
      ))),
    ]);
  }
}

class CashflowScreen extends StatelessWidget { const CashflowScreen({super.key}); @override Widget build(BuildContext context){
  return StreamBuilder<DocumentSnapshot<Map<String,dynamic>>>(stream: FirebaseFirestore.instance.collection('appState').doc('carwash').snapshots(), builder:(context,snap){
    final txs = List<Map<String,dynamic>>.from((snap.data?.data()?['cashflow']?['transactions'] ?? []).map((e)=>Map<String,dynamic>.from(e))).reversed.toList();
    final income = txs.where((t)=>t['type']=='income').fold<double>(0,(s,t)=>s+(t['amount'] as num? ?? 0).toDouble());
    final expense = txs.where((t)=>t['type']=='expense').fold<double>(0,(s,t)=>s + (t['amount'] as num? ?? 0).toDouble());
    return ListView(padding: const EdgeInsets.all(16), children:[
      Text('Cash-Flow', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height:12),
      Wrap(spacing:12, runSpacing:12, children:[_mini('Income','Ksh ${income.toStringAsFixed(2)}'), _mini('Expenses','Ksh ${expense.toStringAsFixed(2)}'), _mini('Net','Ksh ${(income-expense).toStringAsFixed(2)}')]),
      const SizedBox(height:12),
      ...txs.map((t)=>Card(child: ListTile(leading: Icon(t['type']=='income'?Icons.arrow_downward:Icons.arrow_upward, color: t['type']=='income'?Colors.green:Colors.red), title: Text('${t['description'] ?? ''}'), subtitle: Text('${t['date'] ?? ''} � ${t['paymentMethod'] ?? ''} ${t['paymentReference'] ?? ''}'), trailing: Text('Ksh ${(t['amount']??0).toString()}', style: TextStyle(color: t['type']=='income'?Colors.green:Colors.red, fontWeight: FontWeight.bold)))),
    ]);
  });
}

class ReportsScreen extends StatefulWidget { const ReportsScreen({super.key}); @override State<ReportsScreen> createState()=>_ReportsScreenState; }
class _ReportsScreenState extends State<ReportsScreen> {
  final noteCtrl=TextEditingController(); String? vehicleId; String? image; String msg='';
  Future<void> addReport() async {
    if (vehicleId == null) return setState(()=>msg='Select a vehicle');
    final docRef = FirebaseFirestore.instance.collection('appState').doc('carwash');
    await FirebaseFirestore.instance.runTransaction((tx) async {
      final snap = await tx.get(docRef);
      final reports = Map<String,dynamic>.from((snap.data() ?? {})['imagesReports'] ?? {});
      reports[FirebaseFirestore.instance.collection('_').doc().id] = {
        'vehicleId':vehicleId,'note':noteCtrl.text.trim(),'imageBase64':image,'capturedAt':DateFormat('yyyy-MM-dd HH:mm').format(DateTime.now()),
      };
      tx.set(docRef, {'imagesReports':reports}, SetOptions(merge:true));
    });
    noteCtrl.clear(); image=null; setState(()=>msg='Report added');
  }
  @override Widget build(BuildContext context){
    return StreamBuilder<DocumentSnapshot<Map<String,dynamic>>>(stream: FirebaseFirestore.instance.collection('appState').doc('carwash').snapshots(), builder:(context,snap){
      final data = snap.data?.data() ?? {};
      final vehicles = Map<String,dynamic>.from(data['vehicles'] ?? {}).values.map((e)=>Map<String,dynamic>.from(e)).toList();
      final reports = Map<String,dynamic>.from(data['imagesReports'] ?? {}).values.map((e)=>Map<String,dynamic>.from(e)).toList().reversed.toList();
      return ListView(padding: const EdgeInsets.all(16), children:[
        Text('Image Reports', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height:12),
        Card(child: Padding(padding: const EdgeInsets.all(12), child: Column(children:[
          DropdownButtonFormField<String>(value: vehicleId, items: vehicles.map((v)=>DropdownMenuItem(value:v['id'].toString(),child:Text('${v['plate'] ?? ''} ${v['model'] ?? ''}))).toList(), onChanged:(v)=>setState(()=>vehicleId=v), decoration: const InputDecoration(labelText:'Vehicle', border: OutlineInputBorder())), const SizedBox(height:8),
          TextField(controller: noteCtrl, decoration: const InputDecoration(labelText:'Note', border: OutlineInputBorder())), const SizedBox(height:8),
          ImagePickerRow(preview: image, onPicked: (v)=>setState(()=>image=v)),
          FilledButton(onPressed: addReport, child: const Text('Add Report')),
          if (msg.isNotEmpty) Padding(padding: const EdgeInsets.only(top:8), child: Text(msg, style: const TextStyle(color: Colors.green))),
        ])),
      ]),
      const SizedBox(height:12),
      if (reports.isEmpty) const Card(child: ListTile(title: Text('No reports yet'))) else ...reports.map((r)=>Card(child: ListTile(leading: r['imageBase64'] != null ? Image.network(r['imageBase64'], width: 56, height: 56, fit: BoxFit.cover) : const Icon(Icons.image), title: Text('${r['note'] ?? 'Report'}'), subtitle: Text('${r['capturedAt'] ?? ''}'))),
      ]);
    });
  }
}

class CarpetJobsScreen extends StatelessWidget { const CarpetJobsScreen({super.key}); @override Widget build(BuildContext context){
  return StreamBuilder<QuerySnapshot<Map<String,dynamic>>>(stream: FirebaseFirestore.instance.collection('carpetJobs').snapshots(), builder:(context,snap){
    final docs = snap.data?.docs ?? [];
    return ListView(padding: const EdgeInsets.all(16), children:[
      Text('Carpet Jobs', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height:12),
      if (docs.isEmpty) const Card(child: ListTile(title: Text('No carpet jobs yet'))) else ...docs.map((d){
        final j=d.data();
        return Card(child: ListTile(leading: j['image'] != null ? Image.network(j['image'], width: 56, height: 56, fit: BoxFit.cover) : const Icon(Icons.cleaning_services), title: Text('${j['carpetType'] ?? 'Carpet'} � ${j['ownerName'] ?? ''}'), subtitle: Text('${j['areaSqm'] ?? 0} m� � ${j['distanceKm'] ?? 0} km � ${j['status'] ?? ''}\nTotal Ksh ${(j['totalFee'] ?? 0).toString()}'), trailing: DropdownButton<String>(value: j['status'] ?? 'requested', items: ['requested','picked_up','ready','completed','cancelled'].map((s)=>DropdownMenuItem(value:s,child:Text(s))).toList(), onChanged:(v){
          FirebaseFirestore.instance.collection('carpetJobs').doc(d.id).update({'status':v,'updatedAt':DateTime.now().toIso8601String()});
        }),
      ));
    });
  ]);
}

class CarpetMyScreen extends StatelessWidget { const CarpetMyScreen({super.key}); @override Widget build(BuildContext context){
  final uid = FirebaseAuth.instance.currentUser?.uid;
  return StreamBuilder<QuerySnapshot<Map<String,dynamic>>>(stream: FirebaseFirestore.instance.collection('carpetJobs').where('ownerUid', isEqualTo: uid).snapshots(), builder:(context,snap){
    final docs = snap.data?.docs ?? [];
    return ListView(padding: const EdgeInsets.all(16), children:[
      Text('My Carpets', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height:12),
      if (docs.isEmpty) const Card(child: ListTile(title: Text('No carpet bookings yet.'))) else ...docs.map((d){
        final j=d.data();
        return Card(child: ListTile(leading: j['image'] != null ? Image.network(j['image'], width: 56, height: 56, fit: BoxFit.cover) : const Icon(Icons.cleaning_services), title: Text('${j['carpetType'] ?? 'Carpet'} (${j['status'] ?? ''})'), subtitle: Text('${j['areaSqm'] ?? 0} m� � Distance ${j['distanceKm'] ?? 0} km\nTotal Ksh ${(j['totalFee'] ?? 0).toString()}'));
      });
    });
  }
}

class CarpetBookScreen extends StatefulWidget { const CarpetBookScreen({super.key}); @override State<CarpetBookScreen> createState()=>_CarpetBookScreenState; }
class _CarpetBookScreenState extends State<CarpetBookScreen> {
  final name=TextEditingController(); final phone=TextEditingController(); final address=TextEditingController(); final lat=TextEditingController(); final lng=TextEditingController(); final len=TextEditingController(); final wid=TextEditingController(); String? image; String msg='';
  double get area => (double.tryParse(len.text) ?? 0) * (double.tryParse(wid.text) ?? 0);
  double get distanceKm {
    final la=double.tryParse(lat.text); final lo=double.tryParse(lng.text);
    if(la==null||lo==null) return 0;
    const R=6371.0; const yardLat=-1.286389; const yardLng=36.817223;
    double toRad(double d)=>d*math.pi/180.0;
    final dLat=toRad(la-yardLat); final dLng=toRad(lo-yardLng);
    final a=math.sin(dLat/2)*math.sin(dLat/2)+math.cos(toRad(yardLat))*math.cos(toRad(la))*math.sin(dLng/2)*math.sin(dLng/2);
    return R*2*math.atan2(math.sqrt(a), math.sqrt(1-a));
  }
  Future<void> save() async {
    final user = FirebaseAuth.instance.currentUser;
    final settingsSnap = await FirebaseFirestore.instance.collection('carpetSettings').doc('default').get();
    final settings = settingsSnap.data() ?? {};
    final feePerSqm = (settings['feePerSqm'] as num?)?.toDouble() ?? 120;
    final feePerKm = (settings['feePerKm'] as num?)?.toDouble() ?? 50;
    final baseFee = (settings['baseFee'] as num?)?.toDouble() ?? 100;
    final minFee = (settings['minFee'] as num?)?.toDouble() ?? 100;
    final dist = double.parse(distanceKm.toStringAsFixed(2));
    final pickupFee = math.max(minFee, baseFee + dist.ceil() * feePerKm);
    final cleaning = area * feePerSqm;
    await FirebaseFirestore.instance.collection('carpetJobs').add({
      'ownerUid': user?.uid, 'ownerUsername': user?.email?.split('@').first ?? 'user',
      'ownerName': name.text.trim(), 'ownerPhone': phone.text.trim(), 'ownerEmail': user?.email ?? '',
      'carpetType':'Area Rug','carpetMake':'Machine-made','lengthM':double.tryParse(len.text),'widthM':double.tryParse(wid.text),'areaSqm':double.parse(area.toStringAsFixed(2)),
      'deliveryMethod':'pickup','pickupAddress':address.text.trim(),'pickupLat':double.tryParse(lat.text),'pickupLng':double.tryParse(lng.text),
      'distanceKm':dist,'pickupFee':pickupFee,'stdCleaningFee':cleaning,'totalFee':cleaning+pickupFee,'image':image,
      'status':'requested','createdAt':DateTime.now().toIso8601String(),'updatedAt':DateTime.now().toIso8601String(),
    });
    setState(()=>msg='Booking submitted. Distance ${dist.toStringAsFixed(2)} km, total Ksh ${(cleaning+pickupFee).toStringAsFixed(2)}');
  }
  @override Widget build(BuildContext context){
    final dist = distanceKm;
    return ListView(padding: const EdgeInsets.all(16), children:[
      Text('Book Carpet', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height:12),
      ImagePickerRow(preview: image, onPicked: (v)=>setState(()=>image=v)),
      TextField(controller:name, decoration: const InputDecoration(labelText:'Your Name', border: OutlineInputBorder())), const SizedBox(height:8),
      TextField(controller:phone, decoration: const InputDecoration(labelText:'Phone', border: OutlineInputBorder())), const SizedBox(height:8),
      TextField(controller:len, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText:'Length (m)', border: OutlineInputBorder())), const SizedBox(height:8),
      TextField(controller:wid, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText:'Width (m)', border: OutlineInputBorder())), const SizedBox(height:8),
      TextField(controller:address, decoration: const InputDecoration(labelText:'Pickup Address', border: OutlineInputBorder())), const SizedBox(height:8),
      TextField(controller:lat, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText:'Pickup Latitude', border: OutlineInputBorder())), const SizedBox(height:8),
      TextField(controller:lng, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText:'Pickup Longitude', border: OutlineInputBorder())), const SizedBox(height:8),
      Card(child: Padding(padding: const EdgeInsets.all(12), child: Text('Area: ${area.toStringAsFixed(2)} m�\nDistance: ${dist.toStringAsFixed(2)} km\nEstimated total: Ksh ${(area*120 + (100 + dist.ceil()*50)).toStringAsFixed(2)}'))),
      const SizedBox(height:8), FilledButton(onPressed: save, child: const Text('Submit Booking')),
      if (msg.isNotEmpty) Padding(padding: const EdgeInsets.only(top:8), child: Text(msg, style: const TextStyle(color: Colors.green))),
    ]);
  }
}

class InboxScreen extends StatelessWidget { const InboxScreen({super.key}); @override Widget build(BuildContext context){
  final uid = FirebaseAuth.instance.currentUser?.uid;
  return StreamBuilder<QuerySnapshot<Map<String,dynamic>>>(stream: FirebaseFirestore.instance.collection('carpetInAppNotifications').where('ownerUid', isEqualTo: uid).snapshots(), builder:(context,snap){
    final docs = snap.data?.docs ?? [];
    return ListView(padding: const EdgeInsets.all(16), children:[
      Text('Inbox', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height:12),
      if (docs.isEmpty) const Card(child: ListTile(title: Text('No notifications yet'))) else ...docs.map((d){ final n=d.data(); return Card(child: ListTile(title: Text(n['title'] ?? 'Notification'), subtitle: Text(n['message'] ?? ''))); }),
    ];
  });
}

class AdminScreen extends StatelessWidget { const AdminScreen({super.key}); @override Widget build(BuildContext context){
  final me = FirebaseAuth.instance.currentUser;
  final myTenant = (me?.email ?? '').endsWith('@carwash.com') && ['carwash@carwash.com','carpet@carwash.com'].contains(me?.email) ? me?.email?.split('@').first : null;
  return StreamBuilder<QuerySnapshot<Map<String,dynamic>>>(stream: FirebaseFirestore.instance.collection('users').snapshots(), builder:(context,snap){
    final docs = snap.data?.docs ?? [];
    final isSuper = me?.email == 'admin@carwash.com';
    final visible = docs.where((d) {
      if (isSuper) return true;
      final data = d.data();
      final role = data['role'] ?? 'user';
      final tenantId = (data['tenant'] as Map?)?['id'];
      return d.id == me?.uid || role == 'customer' || role == 'home_owner' || (myTenant != null && tenantId == 'tenant_$myTenant');
    }).toList();
    return ListView(padding: const EdgeInsets.all(16), children:[
      Text('Users (Firebase)', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height:12),
      const Card(child: ListTile(title: Text('Firebase-only'), subtitle: Text('Super admin sees all; tenant admins see own account + customers.'))),
      const SizedBox(height:8),
      ...visible.map((d){ final u=d.data(); return Card(child: ListTile(title: Text(u['email'] ?? d.id), subtitle: Text('Role: ${u['role'] ?? 'user'}'))); }),
    ]);
  }
}

class TenantsScreen extends StatefulWidget { const TenantsScreen({super.key}); @override State<TenantsScreen> createState()=>_TenantsScreenState; }
class _TenantsScreenState extends State<TenantsScreen> {
  final name=TextEditingController(); String module='carwash'; String msg='';
  Future<void> addTenant() async {
    if(name.text.trim().isEmpty) return;
    await FirebaseFirestore.instance.collection('tenants').add({'name':name.text.trim(),'activeModule':module,'createdAt':DateTime.now().toIso8601String()});
    name.clear(); setState(()=>msg='Tenant added');
  }
  @override Widget build(BuildContext context){
    return ListView(padding: const EdgeInsets.all(16), children:[
      Text('Tenants (Firebase)', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height:12),
      TextField(controller:name, decoration: const InputDecoration(labelText:'Tenant name', border: OutlineInputBorder())), const SizedBox(height:8),
      DropdownButtonFormField<String>(value: module, items: const [DropdownMenuItem(value:'carwash',child:Text('Car Wash')), DropdownMenuItem(value:'carpet',child:Text('Carpet')), DropdownMenuItem(value:'both',child:Text('Both'))], onChanged:(v)=>setState(()=>module=v!), decoration: const InputDecoration(labelText:'Module', border: OutlineInputBorder())), const SizedBox(height:8),
      FilledButton(onPressed:addTenant, child: const Text('Add Tenant')),
      if(msg.isNotEmpty) Padding(padding: const EdgeInsets.only(top:8), child: Text(msg, style: const TextStyle(color: Colors.green))),
      const SizedBox(height:16),
      StreamBuilder<QuerySnapshot<Map<String,dynamic>>>(stream: FirebaseFirestore.instance.collection('tenants').snapshots(), builder:(context,snap){
        final docs=snap.data?.docs ?? [];
        if(docs.isEmpty) return const Card(child: ListTile(title: Text('No tenants yet'))); return Column(children: docs.map((d){ final t=d.data(); return Card(child: ListTile(title: Text(t['name'] ?? ''), subtitle: Text('Module: ${t['activeModule'] ?? 'carwash'}'), trailing: IconButton(icon: const Icon(Icons.delete), onPressed: ()=>FirebaseFirestore.instance.collection('tenants').doc(d.id).delete()))); }).toList());
      })
    ]);
  }
}

class WhatsAppSettingsScreen extends StatefulWidget {
  final User? user;
  const WhatsAppSettingsScreen({super.key, required this.user});
  @override State<WhatsAppSettingsScreen> createState() => _WhatsAppSettingsScreenState();
}

class _WhatsAppSettingsScreenState extends State<WhatsAppSettingsScreen> {
  final _tokenCtrl = TextEditingController();
  final _phoneIdCtrl = TextEditingController();
  final _businessPhoneCtrl = TextEditingController(text: '254108316608');
  final _formKey = GlobalKey<FormState>();
  String _status = '';
  String? _error;
  bool _busy = false;
  String? _updatedAt;

  @override void initState() { super.initState(); _loadSettings(); }
  Future<void> _loadSettings() async {
    if (widget.user == null) return;
    try {
      final snap = await FirebaseFirestore.instance.collection('appSettings').doc('whatsapp').get();
      final data = snap.data() ?? {};
      setState(() {
        _tokenCtrl.text = data['token'] ?? '';
        _phoneIdCtrl.text = data['phoneNumberId'] ?? '';
        _businessPhoneCtrl.text = data['businessPhone'] ?? '254108316608';
        _updatedAt = data['updatedAt'] as String?;
      });
    } catch (e) { setState(() => _error = 'Could not load settings: $e'); }
  }
  Future<void> _saveSettings() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _busy = true);
    try {
      final data = { 'token': _tokenCtrl.text.trim(), 'phoneNumberId': _phoneIdCtrl.text.trim(), 'businessPhone': _businessPhoneCtrl.text.trim(), 'updatedAt': DateTime.now().toIso8601String(), 'updatedBy': widget.user?.email ?? 'super_admin' };
      await FirebaseFirestore.instance.collection('appSettings').doc('whatsapp').set(data, SetOptions(merge: true));
      setState(() { _status = 'WhatsApp Cloud API settings saved in Firebase.'; _error = null; });
    } catch (err) { setState(() => _error = err.message || 'Save failed'); } finally { setState(() => _busy = false); }
  }
  Future<void> _resetToken() async { setState(() => _busy = true); try { await FirebaseFirestore.instance.collection('appSettings').doc('whatsapp').update({'token': '', 'updatedAt': DateTime.now().toIso8601String(), 'updatedBy': widget.user?.email ?? 'super_admin'}); setState(() { _tokenCtrl.clear(); _status = 'WhatsApp token cleared. Enter a new Meta token to resume delivery.'; }); } catch (err) { setState(() => _error = err.message || 'Reset failed'); } finally { setState(() => _busy = false); } }
  @override Widget build(BuildContext context) { return Scaffold(appBar: AppBar(title: const Text('WhatsApp Cloud API (Super Admin)')), body: SingleChildScrollView(padding: const EdgeInsets.all(16), child: Form(key: _formKey, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [ const Text('Credentials are stored in Firestore `appSettings/whatsapp`, readable only by Super Admin.'), const SizedBox(height: 8), _status != '' ? Text(_status, style: const TextStyle(color: Colors.green)) : const SizedBox.shrink(), _error != null ? Text(_error, style: const TextStyle(color: Colors.red)) : const SizedBox.shrink(), const SizedBox(height: 16), const Text('Meta Access Token', style: TextStyle(fontWeight: FontWeight.bold)), TextFormField(controller: _tokenCtrl, decoration: const InputDecoration(hintText: 'Paste Meta permanent/system-user token', autoComplete: 'off'), obscureText: true, validator: (v) => v!.isEmpty ? 'Required' : null), const SizedBox(height: 12), const Text('Meta Phone Number ID', style: TextStyle(fontWeight: FontWeight.bold)), TextFormField(controller: _phoneIdCtrl, decoration: const InputDecoration(hintText: 'Numeric Phone Number ID from Meta Business Suite'), validator: (v) => v!.isEmpty ? 'Required' : null), const SizedBox(height: 12), const Text('WhatsApp Business Number (E.164)', style: TextStyle(fontWeight: FontWeight.bold)), TextFormField(controller: _businessPhoneCtrl, decoration: const InputDecoration(hintText: 'e.g. 254108316608')), const SizedBox(height: 24), _busy ? const CircularProgressIndicator() : Row(children: [ ElevatedButton(onPressed: () => _saveSettings(), child: const Text('Save WhatsApp Settings')), const SizedBox(width: 8), OutlinedButton(onPressed: _tokenCtrl.text.isNotEmpty ? _resetToken : null, child: const Text('Reset Token')) ],), const SizedBox(height: 16), const Text('Meta Webhook Callback URL: https://carwash-webhook.onrender.com/api/whatsapp_webhook', style: TextStyle(color: Colors.grey, fontSize: .85)), const Text('Verify Token: carwash_whatsapp_verify_2024', style: TextStyle(color: Colors.grey, fontSize: .85)), const SizedBox(height: 8), Text('Last updated: $_updatedAt', style: const TextStyle(color: Colors.grey, fontSize: .85)), ]));
  }
}
"