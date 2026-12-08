class Product {
  final int id;
  final String sku;
  final String nombre;
  final String descripcion;
  final double precio;
  final int stock;
  final int stockMinimo;
  final String categoriaNombre;

  Product({
    required this.id,
    required this.sku,
    required this.nombre,
    required this.descripcion,
    required this.precio,
    required this.stock,
    required this.stockMinimo,
    required this.categoriaNombre,
  });

  factory Product.fromJson(Map<String, dynamic> json) {
    return Product(
      id: json['id'] ?? 0,
      sku: json['sku'] ?? '',
      nombre: json['nombre'] ?? '',
      descripcion: json['descripcion'] ?? '',
      precio: (json['precio'] as num?)?.toDouble() ?? 0.0,
      stock: json['stock'] ?? 0,
      stockMinimo: json['stock_minimo'] ?? 5,
      categoriaNombre: json['categoria_nombre'] ?? 'General',
    );
  }
}
