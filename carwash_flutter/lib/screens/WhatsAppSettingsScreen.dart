import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'LoginScreen.dart';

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

  @override
  void initState() {
    super.initState();
    _loadSettings();
  }

  Future<void> _loadSettings() async {
    if (widget.user == null) return;
    try {
      final snap = await FirebaseFirestore.instance
          .collection('appSettings')
          .doc('whatsapp')
          .get();
      final data = snap.data() ?? {};
      setState(() {
        _tokenCtrl.text = data['token'] ?? '';
        _phoneIdCtrl.text = data['phoneNumberId'] ?? '';
        _businessPhoneCtrl.text = data['businessPhone'] ?? '254108316608';
        _updatedAt = data['updatedAt'] as String?;
      });
    } catch (e) {
      setState(() => _error = 'Could not load settings: $e');
    }
  }

  Future<void> _saveSettings() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _busy = true);
    try {
      final data = {
        'token': _tokenCtrl.text.trim(),
        'phoneNumberId': _phoneIdCtrl.text.trim(),
        'businessPhone': _businessPhoneCtrl.text.trim(),
        'updatedAt': DateTime.now().toIso8601String(),
        'updatedBy': widget.user?.email ?? 'super_admin',
      };
      await FirebaseFirestore.instance
          .collection('appSettings')
          .doc('whatsapp')
          .set(data, SetOptions(merge: true));
      setState(() {
        _status = 'WhatsApp Cloud API settings saved in Firebase.';
        _error = null;
      });
    } catch (err) {
      setState(() => _error = err.message || 'Save failed');
    } finally {
      setState(() => _busy = false);
    }
  }

  Future<void> _resetToken() async {
    setState(() => _busy = true);
    try {
      await FirebaseFirestore.instance
          .collection('appSettings')
          .doc('whatsapp')
          .update({'token': '', 'updatedAt': DateTime.now().toIso8601String(), 'updatedBy': widget.user?.email ?? 'super_admin'});
      setState(() {
        _tokenCtrl.clear();
        _status = 'WhatsApp token cleared. Enter a new Meta token to resume delivery.';
      });
    } catch (err) {
      setState(() => _error = err.message || 'Reset failed');
    } finally {
      setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('WhatsApp Cloud API (Super Admin)')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Form(key: _formKey, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Text(
            'Credentials are stored in Firestore `appSettings/whatsapp`, readable only by Super Admin.',
            style: TextStyle(color: Colors.grey, fontSize: .85),
          ),
          const SizedBox(height: 8),
          _status != '' ? Text(_status, style: const TextStyle(color: Colors.green)) : const SizedBox.shrink(),
          _error != null ? Text(_error, style: const TextStyle(color: Colors.red)) : const SizedBox.shrink(),
          const SizedBox(height: 16),
          const Text('Meta Access Token', style: TextStyle(fontWeight: FontWeight.bold)),
          TextFormField(
            controller: _tokenCtrl,
            decoration: const InputDecoration(hintText: 'Paste Meta permanent/system-user token', autoComplete: 'off'),
            obscureText: true,
            validator: (v) => v!.isEmpty ? 'Required' : null,
          ),
          const SizedBox(height: 12),
          const Text('Meta Phone Number ID', style: TextStyle(fontWeight: FontWeight.bold)),
          TextFormField(
            controller: _phoneIdCtrl,
            decoration: const InputDecoration(hintText: 'Numeric Phone Number ID from Meta Business Suite'),
            validator: (v) => v!.isEmpty ? 'Required' : null,
          ),
          const SizedBox(height: 12),
          const Text('WhatsApp Business Number (E.164)', style: TextStyle(fontWeight: FontWeight.bold)),
          TextFormField(
            controller: _businessPhoneCtrl,
            decoration: const InputDecoration(hintText: 'e.g. 254108316608'),
          ),
          const SizedBox(height: 24),
          _busy
              ? const CircularProgressIndicator()
              : Row(children: [
            ElevatedButton(
              onPressed: () => _saveSettings(),
              child: const Text('Save WhatsApp Settings'),
            ),
            const SizedBox(width: 8),
            OutlinedButton(
              onPressed: _tokenCtrl.text.isNotEmpty ? _resetToken : null,
              child: const Text('Reset Token'),
            ),
          ]),
          const SizedBox(height: 16),
          const Text(
            'Meta Webhook Callback URL: https://carwash-webhook.onrender.com/api/whatsapp_webhook',
            style: TextStyle(color: Colors.grey, fontSize: .85),
          ),
          const Text(
            'Verify Token: carwash_whatsapp_verify_2024',
            style: TextStyle(color: Colors.grey, fontSize: .85),
          ),
          const SizedBox(height: 8),
          Text('Last updated: $_updatedAt', style: const TextStyle(color: Colors.grey, fontSize: .85)),
        ])),
      ),
    );
  }
}