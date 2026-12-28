import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:intl/intl.dart';
import '../services/image_service.dart';
import '../utils.dart';
import 'dart:math' as math;
import '../widgets/image_picker_row.dart';
class CarpetBookScreen extends StatefulWidget { const CarpetBookScreen({super.key}); @override State<CarpetBookScreen> createState()=>_CarpetBookScreenState(); }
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
      Card(child: Padding(padding: const EdgeInsets.all(12), child: Text('Area: ${area.toStringAsFixed(2)} m-\nDistance: ${dist.toStringAsFixed(2)} km\nEstimated total: Ksh ${(area*120 + (100 + dist.ceil()*50)).toStringAsFixed(2)}'))),
      const SizedBox(height:8), FilledButton(onPressed: save, child: const Text('Submit Booking')),
      if (msg.isNotEmpty) Padding(padding: const EdgeInsets.only(top:8), child: Text(msg, style: const TextStyle(color: Colors.green))),
    ]);
  }
}
