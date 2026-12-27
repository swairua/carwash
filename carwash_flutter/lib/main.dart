import 'package:flutter/material.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'dart:math' as math;
import 'package:intl/intl.dart';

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
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'CarWash',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF0F766E)), useMaterial3: true, scaffoldBackgroundColor: const Color(0xFFF3F6F8)),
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
        if (snap.connectionState == ConnectionState.waiting) return const Scaffold(body: Center(child: CircularProgressIndicator()));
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
  if (raw == 'homeowner' || raw == 'customer') return 'homeowner@carwash.com';
  return '$raw@carwash.com';
}
String roleForEmail(String email) {
  if (email == 'admin@carwash.com') return 'super_admin';
  if (email == 'cashier@carwash.com') return 'cashier';
  if (email == 'homeowner@carwash.com') return 'home_owner';
  return 'user';
}

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});
  @override State<LoginScreen> createState() => _LoginScreenState();
}
class _LoginScreenState extends State<LoginScreen> {
  final userCtrl = TextEditingController(text: 'admin');
  final passCtrl = TextEditingController(text: '123456');
  String? error; bool busy = false;
  Future<void> login() async {
    setState(() { busy = true; error = null; });
    try {
      final email = normalizeEmail(userCtrl.text);
      try {
        await FirebaseAuth.instance.signInWithEmailAndPassword(email: email, password: passCtrl.text);
      } on FirebaseAuthException catch (e) {
        if (['user-not-found', 'invalid-credential', 'wrong-password'].contains(e.code)) {
          final cred = await FirebaseAuth.instance.createUserWithEmailAndPassword(email: email, password: passCtrl.text);
          await FirebaseFirestore.instance.collection('users').doc(cred.user!.uid).set({'email': email, 'role': roleForEmail(email), 'createdAt': DateTime.now().millisecondsSinceEpoch}, SetOptions(merge: true));
        } else { rethrow; }
      }
    } catch (e) { setState(() { error = e.toString(); }); }
    finally { if (mounted) setState(() { busy = false; }); }
  }
  @override Widget build(BuildContext context) {
    return Scaffold(body: Center(child: SingleChildScrollView(padding: const EdgeInsets.all(20), child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 420), child: Card(child: Padding(padding: const EdgeInsets.all(20), child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      const Text('🧼 CarWash & Carpet Cleaning', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
      const SizedBox(height: 8), const Text('Firebase login (web + mobile same backend)'), const SizedBox(height: 16),
      TextField(controller: userCtrl, decoration: const InputDecoration(labelText: 'User / Email', border: OutlineInputBorder())),
      const SizedBox(height: 12),
      TextField(controller: passCtrl, obscureText: true, decoration: const InputDecoration(labelText: 'Password', border: OutlineInputBorder())),
      if (error != null) Padding(padding: const EdgeInsets.only(top: 10), child: Text(error!, style: const TextStyle(color: Colors.red))),
      const SizedBox(height: 16),
      FilledButton(onPressed: busy ? null : login, child: Text(busy ? 'Signing in...' : 'Sign In')),
      const SizedBox(height: 12),
      const Text('Demo: admin/123456, cashier/100000, homeowner/123456', style: TextStyle(fontSize: 12)),
    ])))))));
  }
}

class HomeShell extends StatefulWidget {
  final User user; const HomeShell({super.key, required this.user});
  @override State<HomeShell> createState() => _HomeShellState();
}
class _HomeShellState extends State<HomeShell> {
  int index = 0; String role = 'user';
  @override void initState() { super.initState(); _loadRole(); }
  Future<void> _loadRole() async {
    final email = widget.user.email ?? '';
    final fallback = roleForEmail(email);
    try {
      final snap = await FirebaseFirestore.instance.collection('users').doc(widget.user.uid).get();
      setState(() { role = (snap.data()?['role'] as String?) ?? fallback; });
    } catch (_) { setState(() { role = fallback; }); }
  }

  @override Widget build(BuildContext context) {
    final isHomeOwner = role == 'home_owner';
    final pages = isHomeOwner
      ? const [CarpetMyScreen(), CarpetBookScreen(), InboxScreen()]
      : [const DashboardScreen(), const WashEntryScreen(), const VehiclesScreen(), const CashflowScreen(), const ReportsScreen(), const CarpetJobsScreen(), const TenantsScreen(), const AdminScreen()];
    final items = isHomeOwner
      ? const [BottomNavigationBarItem(icon: Icon(Icons.list_alt), label: 'My Carpets'), BottomNavigationBarItem(icon: Icon(Icons.add_box), label: 'Book'), BottomNavigationBarItem(icon: Icon(Icons.inbox), label: 'Inbox')]
      : const [BottomNavigationBarItem(icon: Icon(Icons.dashboard), label: 'Home'), BottomNavigationBarItem(icon: Icon(Icons.local_car_wash), label: 'Wash'), BottomNavigationBarItem(icon: Icon(Icons.directions_car), label: 'Vehicles'), BottomNavigationBarItem(icon: Icon(Icons.payments), label: 'Cashflow'), BottomNavigationBarItem(icon: Icon(Icons.bar_chart), label: 'Reports'), BottomNavigationBarItem(icon: Icon(Icons.cleaning_services), label: 'Carpets'), BottomNavigationBarItem(icon: Icon(Icons.apartment), label: 'Tenants'), BottomNavigationBarItem(icon: Icon(Icons.admin_panel_settings), label: 'Admin')];
    final safeIndex = index >= pages.length ? 0 : index;
    return Scaffold(
      appBar: AppBar(title: Text(isHomeOwner ? 'Carpet Customer' : 'CarWash'), actions: [
        Padding(padding: const EdgeInsets.symmetric(horizontal: 8), child: Center(child: Text(role, style: const TextStyle(fontSize: 12)))),
        IconButton(onPressed: () => FirebaseAuth.instance.signOut(), icon: const Icon(Icons.logout)),
      ]),
      body: SafeArea(child: pages[safeIndex]),
      bottomNavigationBar: BottomNavigationBar(currentIndex: safeIndex, type: BottomNavigationBarType.fixed, onTap: (i) => setState(() => index = i), items: items),
    );
  }
}

class DashboardScreen extends StatelessWidget { const DashboardScreen({super.key});
  @override Widget build(BuildContext context) {
    final today = DateFormat('yyyy-MM-dd').format(DateTime.now());
    return StreamBuilder<DocumentSnapshot<Map<String,dynamic>>>(stream: FirebaseFirestore.instance.collection('appState').doc('carwash').snapshots(), builder: (context, snap) {
      final data = snap.data?.data() ?? {};
      final vehicles = Map<String,dynamic>.from(data['vehicles'] ?? {});
      final txs = List<Map<String,dynamic>>.from((data['cashflow']?['transactions'] ?? []).map((e)=>Map<String,dynamic>.from(e)));
      final todayTx = txs.where((t)=>t['date']==today);
      final income = todayTx.where((t)=>t['type']=='income').fold<double>(0,(s,t)=>s + (t['amount'] as num? ?? 0).toDouble());
      final expense = todayTx.where((t)=>t['type']=='expense').fold<double>(0,(s,t)=>s + (t['amount'] as num? ?? 0).toDouble());
      return ListView(padding: const EdgeInsets.all(16), children: [
        Text('Dashboard ($today)', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height: 12),
        Wrap(spacing: 12, runSpacing: 12, children: [_stat('Vehicles','${vehicles.length}'), _stat('Income','Ksh ${income.toStringAsFixed(2)}'), _stat('Expenses','Ksh ${expense.toStringAsFixed(2)}'), _stat('Net','Ksh ${(income-expense).toStringAsFixed(2)}')]),
        const SizedBox(height: 16), const Card(child: ListTile(leading: Icon(Icons.cloud_done), title: Text('Firebase backend'), subtitle: Text('Same Firestore/Auth as web app. Works on mobile + web.'))),
      ]);
    });
  }
  static Widget _stat(String label, String value) => SizedBox(width: 170, child: Card(child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(label, style: const TextStyle(color: Colors.grey)), const SizedBox(height: 6), Text(value, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold))]))));
}

class WashEntryScreen extends StatefulWidget { const WashEntryScreen({super.key}); @override State<WashEntryScreen> createState()=>_WashEntryScreenState(); }
class _WashEntryScreenState extends State<WashEntryScreen> {
  final plate=TextEditingController(); final model=TextEditingController(); final amount=TextEditingController(); final ref=TextEditingController();
  String service='Normal Wash'; String method='Cash'; String msg='';
  Future<void> save() async {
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
      vehicles[id] = {'id':id,'plate':plate.text.trim(),'model':model.text.trim(),'type':model.text.trim(),'service':service,'lastWash':now,'payment':double.tryParse(amount.text) ?? 0,'paymentMethod':method,'paymentReference':ref.text.trim(),'transactionId':txId};
      txs.add({'id':txId,'date':now,'type':'income','amount':double.tryParse(amount.text) ?? 0,'description':'$service - ${model.text.trim()} ${plate.text.trim()}','category':'Wash Services','paymentMethod':method,'paymentReference':ref.text.trim()});
      tx.set(docRef, {'vehicles':vehicles,'cashflow':{'transactions':txs},'updatedAt':DateTime.now().millisecondsSinceEpoch}, SetOptions(merge:true));
    });
    setState(()=>msg='Wash recorded for ${plate.text}');
    plate.clear(); model.clear(); amount.clear(); ref.clear();
  }
  @override Widget build(BuildContext context){
    return ListView(padding: const EdgeInsets.all(16), children:[
      Text('Wash Entry', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height:12),
      TextField(controller: plate, decoration: const InputDecoration(labelText:'Number Plate', border: OutlineInputBorder())), const SizedBox(height:8),
      TextField(controller: model, decoration: const InputDecoration(labelText:'Model', border: OutlineInputBorder())), const SizedBox(height:8),
      DropdownButtonFormField<String>(value: service, items: ['Normal Wash','Premium Wash','Interior Cleaning','Detailing'].map((e)=>DropdownMenuItem(value:e,child:Text(e))).toList(), onChanged:(v)=>setState(()=>service=v!), decoration: const InputDecoration(border: OutlineInputBorder())), const SizedBox(height:8),
      TextField(controller: amount, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText:'Payment (Ksh)', border: OutlineInputBorder())), const SizedBox(height:8),
      DropdownButtonFormField<String>(value: method, items: ['Cash','M-Pesa','Bank'].map((e)=>DropdownMenuItem(value:e,child:Text(e))).toList(), onChanged:(v)=>setState(()=>method=v!), decoration: const InputDecoration(labelText:'Mode of Payment', border: OutlineInputBorder())), const SizedBox(height:8),
      TextField(controller: ref, decoration: const InputDecoration(labelText:'Payment Reference', border: OutlineInputBorder())), const SizedBox(height:12),
      FilledButton(onPressed: save, child: const Text('Record Wash')),
      if (msg.isNotEmpty) Padding(padding: const EdgeInsets.only(top:8), child: Text(msg, style: const TextStyle(color: Colors.green))),
    ]);
  }
}

class VehiclesScreen extends StatelessWidget { const VehiclesScreen({super.key});
  @override Widget build(BuildContext context){
    return StreamBuilder<DocumentSnapshot<Map<String,dynamic>>>(stream: FirebaseFirestore.instance.collection('appState').doc('carwash').snapshots(), builder:(context,snap){
      final vehicles = Map<String,dynamic>.from(snap.data?.data()?['vehicles'] ?? {}).values.map((e)=>Map<String,dynamic>.from(e)).toList();
      return ListView(padding: const EdgeInsets.all(16), children:[
        Text('Vehicles', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height:12),
        if (vehicles.isEmpty) const Card(child: ListTile(title: Text('No vehicles yet')))
        else ...vehicles.map((v)=>Card(child: ListTile(title: Text('${v['plate'] ?? ''} - ${v['model'] ?? ''}'), subtitle: Text('${v['service'] ?? ''} · ${v['lastWash'] ?? ''}\nKsh ${(v['payment'] ?? 0).toString()} (${v['paymentMethod'] ?? 'Cash'})')))),
      ]);
    });
  }
}

class CashflowScreen extends StatelessWidget { const CashflowScreen({super.key});
  @override Widget build(BuildContext context){
    return StreamBuilder<DocumentSnapshot<Map<String,dynamic>>>(stream: FirebaseFirestore.instance.collection('appState').doc('carwash').snapshots(), builder:(context,snap){
      final txs = List<Map<String,dynamic>>.from((snap.data?.data()?['cashflow']?['transactions'] ?? []).map((e)=>Map<String,dynamic>.from(e))).reversed.toList();
      final income = txs.where((t)=>t['type']=='income').fold<double>(0,(s,t)=>s+(t['amount'] as num? ?? 0).toDouble());
      final expense = txs.where((t)=>t['type']=='expense').fold<double>(0,(s,t)=>s+(t['amount'] as num? ?? 0).toDouble());
      return ListView(padding: const EdgeInsets.all(16), children:[
        Text('Cash-Flow', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height:12),
        Wrap(spacing:12, runSpacing:12, children:[_mini('Income','Ksh ${income.toStringAsFixed(2)}'), _mini('Expenses','Ksh ${expense.toStringAsFixed(2)}'), _mini('Net','Ksh ${(income-expense).toStringAsFixed(2)}')]),
        const SizedBox(height:12),
        ...txs.map((t)=>Card(child: ListTile(leading: Icon(t['type']=='income'?Icons.arrow_downward:Icons.arrow_upward, color: t['type']=='income'?Colors.green:Colors.red), title: Text('${t['description'] ?? ''}'), subtitle: Text('${t['date'] ?? ''} · ${t['paymentMethod'] ?? ''} ${t['paymentReference'] ?? ''}'), trailing: Text('Ksh ${(t['amount']??0).toString()}', style: TextStyle(color: t['type']=='income'?Colors.green:Colors.red, fontWeight: FontWeight.bold))))),
      ]);
    });
  }
  static Widget _mini(String l,String v)=>SizedBox(width:160,child:Card(child:Padding(padding:const EdgeInsets.all(12),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[Text(l,style:const TextStyle(color:Colors.grey)),Text(v,style:const TextStyle(fontWeight:FontWeight.bold))]))));
}

class ReportsScreen extends StatelessWidget { const ReportsScreen({super.key});
  @override Widget build(BuildContext context){
    return StreamBuilder<DocumentSnapshot<Map<String,dynamic>>>(stream: FirebaseFirestore.instance.collection('appState').doc('carwash').snapshots(), builder:(context,snap){
      final reports = Map<String,dynamic>.from(snap.data?.data()?['imagesReports'] ?? {}).values.map((e)=>Map<String,dynamic>.from(e)).toList();
      return ListView(padding: const EdgeInsets.all(16), children:[
        Text('Reports', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height:12),
        if (reports.isEmpty) const Card(child: ListTile(title: Text('No reports yet')))
        else ...reports.map((r)=>Card(child: ListTile(title: Text(r['note'] ?? 'Report'), subtitle: Text(r['capturedAt'] ?? '')))),
      ]);
    });
  }
}

class CarpetJobsScreen extends StatelessWidget { const CarpetJobsScreen({super.key});
  @override Widget build(BuildContext context){
    return StreamBuilder<QuerySnapshot<Map<String,dynamic>>>(stream: FirebaseFirestore.instance.collection('carpetJobs').snapshots(), builder:(context,snap){
      final docs = snap.data?.docs ?? [];
      return ListView(padding: const EdgeInsets.all(16), children:[
        Text('Carpet Jobs', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height:12),
        if (docs.isEmpty) const Card(child: ListTile(title: Text('No carpet jobs yet')))
        else ...docs.map((d){ final j=d.data(); return Card(child: ListTile(title: Text('${j['carpetType'] ?? 'Carpet'} · ${j['ownerName'] ?? ''}'), subtitle: Text('${j['areaSqm'] ?? 0} m² · ${j['distanceKm'] ?? 0} km · ${j['status'] ?? ''}\nTotal Ksh ${(j['totalFee'] ?? 0).toString()}'))); }),
      ]);
    });
  }
}

class CarpetMyScreen extends StatelessWidget { const CarpetMyScreen({super.key});
  @override Widget build(BuildContext context){
    final uid = FirebaseAuth.instance.currentUser?.uid;
    return StreamBuilder<QuerySnapshot<Map<String,dynamic>>>(stream: FirebaseFirestore.instance.collection('carpetJobs').where('ownerUid', isEqualTo: uid).snapshots(), builder:(context,snap){
      final docs = snap.data?.docs ?? [];
      return ListView(padding: const EdgeInsets.all(16), children:[
        Text('My Carpets', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height:12),
        if (docs.isEmpty) const Card(child: ListTile(title: Text('No carpet bookings yet.')))
        else ...docs.map((d){ final j=d.data(); return Card(child: ListTile(title: Text('${j['carpetType'] ?? 'Carpet'} (${j['status'] ?? ''})'), subtitle: Text('${j['areaSqm'] ?? 0} m² · Distance ${j['distanceKm'] ?? 0} km\nTotal Ksh ${(j['totalFee'] ?? 0).toString()}'))); }),
      ]);
    });
  }
}

class CarpetBookScreen extends StatefulWidget { const CarpetBookScreen({super.key}); @override State<CarpetBookScreen> createState()=>_CarpetBookScreenState(); }
class _CarpetBookScreenState extends State<CarpetBookScreen> {
  final name=TextEditingController(); final phone=TextEditingController(); final address=TextEditingController(); final lat=TextEditingController(); final lng=TextEditingController(); final len=TextEditingController(); final wid=TextEditingController();
  String msg='';
  double get area => (double.tryParse(len.text) ?? 0) * (double.tryParse(wid.text) ?? 0);
  double get distanceKm { final la=double.tryParse(lat.text); final lo=double.tryParse(lng.text); if(la==null||lo==null) return 0; const R=6371.0; double toRad(double d)=>d*3.141592653589793/180.0; final dLat=toRad(la - (-1.286389)); final dLng=toRad(lo - 36.817223); final a = (math.sin(dLat/2)*math.sin(dLat/2)) + (math.cos(toRad(-1.286389))*math.cos(toRad(la))*math.sin(dLng/2)*math.sin(dLng/2)); return R*2*math.atan2(math.sqrt(a), math.sqrt(1-a)); }
  Future<void> save() async {
    final user = FirebaseAuth.instance.currentUser;
    final dist = double.parse(distanceKm.toStringAsFixed(2));
    final pickupFee = 100 + dist.ceil()*50;
    final cleaning = area * 120;
    await FirebaseFirestore.instance.collection('carpetJobs').add({
      'ownerUid': user?.uid, 'ownerUsername': user?.email?.split('@').first ?? 'user',
      'ownerName': name.text.trim(), 'ownerPhone': phone.text.trim(), 'ownerEmail': user?.email ?? '',
      'carpetType':'Area Rug','carpetMake':'Machine-made','lengthM':double.tryParse(len.text),'widthM':double.tryParse(wid.text),'areaSqm':double.parse(area.toStringAsFixed(2)),
      'deliveryMethod':'pickup','pickupAddress':address.text.trim(),'pickupLat':double.tryParse(lat.text),'pickupLng':double.tryParse(lng.text),
      'distanceKm':dist,'pickupFee':pickupFee,'stdCleaningFee':cleaning,'totalFee':cleaning+pickupFee,
      'status':'requested','createdAt':DateTime.now().toIso8601String(),'updatedAt':DateTime.now().toIso8601String(),
    });
    setState(()=>msg='Booking submitted. Distance ${dist.toStringAsFixed(2)} km, total Ksh ${(cleaning+pickupFee).toStringAsFixed(2)}');
  }
  @override Widget build(BuildContext context){
    final dist = distanceKm;
    return ListView(padding: const EdgeInsets.all(16), children:[
      Text('Book Carpet', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height:12),
      TextField(controller:name, decoration: const InputDecoration(labelText:'Your Name', border: OutlineInputBorder())), const SizedBox(height:8),
      TextField(controller:phone, decoration: const InputDecoration(labelText:'Phone', border: OutlineInputBorder())), const SizedBox(height:8),
      TextField(controller:len, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText:'Length (m)', border: OutlineInputBorder())), const SizedBox(height:8),
      TextField(controller:wid, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText:'Width (m)', border: OutlineInputBorder())), const SizedBox(height:8),
      TextField(controller:address, decoration: const InputDecoration(labelText:'Pickup Address', border: OutlineInputBorder())), const SizedBox(height:8),
      TextField(controller:lat, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText:'Pickup Latitude', border: OutlineInputBorder())), const SizedBox(height:8),
      TextField(controller:lng, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText:'Pickup Longitude', border: OutlineInputBorder())), const SizedBox(height:8),
      Card(child: Padding(padding: const EdgeInsets.all(12), child: Text('Area: ${area.toStringAsFixed(2)} m²\nDistance: ${dist.toStringAsFixed(2)} km\nEstimated total: Ksh ${(area*120 + (100 + dist.ceil()*50)).toStringAsFixed(2)}'))),
      const SizedBox(height:8), FilledButton(onPressed: save, child: const Text('Submit Booking')),
      if (msg.isNotEmpty) Padding(padding: const EdgeInsets.only(top:8), child: Text(msg, style: const TextStyle(color: Colors.green))),
    ]);
  }
}

class InboxScreen extends StatelessWidget { const InboxScreen({super.key});
  @override Widget build(BuildContext context){
    final uid = FirebaseAuth.instance.currentUser?.uid;
    return StreamBuilder<QuerySnapshot<Map<String,dynamic>>>(stream: FirebaseFirestore.instance.collection('carpetInAppNotifications').where('ownerUid', isEqualTo: uid).snapshots(), builder:(context,snap){
      final docs = snap.data?.docs ?? [];
      return ListView(padding: const EdgeInsets.all(16), children:[
        Text('Inbox', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height:12),
        if (docs.isEmpty) const Card(child: ListTile(title: Text('No notifications yet')))
        else ...docs.map((d){ final n=d.data(); return Card(child: ListTile(title: Text(n['title'] ?? 'Notification'), subtitle: Text(n['message'] ?? ''))); }),
      ]);
    });
  }
}

class AdminScreen extends StatelessWidget { const AdminScreen({super.key});
  @override Widget build(BuildContext context){
    return StreamBuilder<QuerySnapshot<Map<String,dynamic>>>(stream: FirebaseFirestore.instance.collection('users').snapshots(), builder:(context,snap){
      final docs = snap.data?.docs ?? [];
      return ListView(padding: const EdgeInsets.all(16), children:[
        Text('Admin (Firebase users)', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height:12),
        const Card(child: ListTile(title: Text('Firebase-only mode'), subtitle: Text('Auth, data, and notifications use Firebase. Configure SMTP/WhatsApp/FCM in Firebase Functions env.'))),
        const SizedBox(height:8),
        ...docs.map((d){ final u=d.data(); return Card(child: ListTile(title: Text(u['email'] ?? d.id), subtitle: Text('Role: ${u['role'] ?? 'user'}'))); }),
      ]);
    });
  }
}





class TenantsScreen extends StatefulWidget { const TenantsScreen({super.key}); @override State<TenantsScreen> createState()=>_TenantsScreenState(); }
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
      TextField(controller:name, decoration: const InputDecoration(labelText:'Tenant name', border: OutlineInputBorder())),
      const SizedBox(height:8),
      DropdownButtonFormField<String>(value: module, items: const [DropdownMenuItem(value:'carwash',child:Text('Car Wash')), DropdownMenuItem(value:'carpet',child:Text('Carpet')), DropdownMenuItem(value:'both',child:Text('Both'))], onChanged:(v)=>setState(()=>module=v!), decoration: const InputDecoration(labelText:'Module', border: OutlineInputBorder())),
      const SizedBox(height:8),
      FilledButton(onPressed:addTenant, child: const Text('Add Tenant')),
      if(msg.isNotEmpty) Padding(padding: const EdgeInsets.only(top:8), child: Text(msg, style: const TextStyle(color: Colors.green))),
      const SizedBox(height:16),
      StreamBuilder<QuerySnapshot<Map<String,dynamic>>>(stream: FirebaseFirestore.instance.collection('tenants').snapshots(), builder:(context,snap){
        final docs=snap.data?.docs ?? [];
        if(docs.isEmpty) return const Card(child: ListTile(title: Text('No tenants yet')));
        return Column(children: docs.map((d){ final t=d.data(); return Card(child: ListTile(title: Text(t['name'] ?? ''), subtitle: Text('Module: ${t['activeModule'] ?? 'carwash'}'), trailing: IconButton(icon: const Icon(Icons.delete), onPressed: ()=>FirebaseFirestore.instance.collection('tenants').doc(d.id).delete()))); }).toList());
      })
    ]);
  }
}

