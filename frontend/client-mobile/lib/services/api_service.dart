import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/user.dart';
import '../models/product.dart';
import '../models/cart_item.dart';

class ApiService {
  // En producción/nube compilar con: --dart-define=API_URL=https://tu-gateway.onrender.com/api
  static const String baseUrl = String.fromEnvironment(
    'API_URL',
    defaultValue: 'http://10.0.2.2:3000/api',
  );
  String? _token;

  void setToken(String? token) {
    _token = token;
  }

  Map<String, String> get _headers => {
    'Content-Type': 'application/json',
    if (_token != null) 'Authorization': 'Bearer $_token',
  };

  Future<Map<String, dynamic>> login(String correo, String password) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/login'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'correo': correo, 'password': password}),
    );

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      _token = data['token'];
      return {
        'token': data['token'],
        'user': User.fromJson(data['usuario']),
      };
    } else {
      final error = jsonDecode(response.body);
      throw Exception(error['mensaje'] ?? 'Error de autenticación');
    }
  }

  Future<List<Product>> getProducts({String? busqueda}) async {
    final uri = Uri.parse('$baseUrl/productos').replace(
      queryParameters: {
        if (busqueda != null && busqueda.isNotEmpty) 'busqueda': busqueda,
        'limit': '100',
      },
    );

    final response = await http.get(uri, headers: _headers);
    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      final List list = data['productos'] ?? [];
      return list.map((p) => Product.fromJson(p)).toList();
    } else {
      throw Exception('Error al obtener catálogo de productos');
    }
  }

  Future<Map<String, dynamic>> createSale(List<CartItem> items) async {
    final body = {
      'items': items.map((i) => {
        'productoId': i.product.id,
        'sku': i.product.sku,
        'nombre': i.product.nombre,
        'cantidad': i.quantity,
        'precioUnitario': i.product.precio,
      }).toList(),
      'moneda': 'MXN',
    };

    final response = await http.post(
      Uri.parse('$baseUrl/ventas'),
      headers: _headers,
      body: jsonEncode(body),
    );

    if (response.statusCode == 201) {
      return jsonDecode(response.body);
    } else {
      final err = jsonDecode(response.body);
      throw Exception(err['mensaje'] ?? 'Error al procesar la venta');
    }
  }

  Future<String> chatWithAssistant(String message) async {
    final response = await http.post(
      Uri.parse('$baseUrl/ia/chat'),
      headers: _headers,
      body: jsonEncode({'mensaje': message}),
    );

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      return data['respuesta'] ?? 'Sin respuesta';
    } else {
      throw Exception('Error al comunicarse con el asistente');
    }
  }
}
