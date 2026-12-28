import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:intl/intl.dart';
import '../services/image_service.dart';
import '../utils.dart';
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
