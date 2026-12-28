import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:intl/intl.dart';
import '../services/image_service.dart';
import '../utils.dart';
import '../widgets/image_picker_row.dart';
class WashEntryScreen extends StatefulWidget { const WashEntryScreen({super.key}); @override State<WashEntryScreen> createState()=>_WashEntryScreenState(); }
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
