// ============================================================================
// TALLER PRÁCTICO DE BASES DE DATOS NoSQL (MongoDB Atlas)
// Especialización en Ciencia de Datos
// ============================================================================
// Base de datos: ecommerce_taller
// Colecciones:
//   1. clientes:  _id, nombre, email, ciudad, segmento, fecha_registro, direccion {pais, depto}
//   2. ordenes:   _id, id_cliente, fecha_orden, canal_venta, metodo_pago, estado,
//                 tiempo_entrega_dias, items [{id_producto, cantidad, precio_unit}], total_orden, resena
//   3. productos: _id, sku, nombre, categoria, marca, precio_base ("$47.38"), stock,
//                 atributos {color, talla, peso_kg}
//
// URI de conexión (configurar en MongoDB for VS Code):
// mongodb+srv://estudiante_taller:claseIA@cluster0.wrt7oj0.mongodb.net/
// ============================================================================

use('ecommerce_taller');


// ============================================================================
// NIVEL 1: BAJO (Consultas Básicas, Filtros Simples y Proyecciones)
// ============================================================================

// Consulta 1: Inspección inicial de documentos
// Recupera un único documento de cada colección (clientes, ordenes y productos)
// para verificar la estructura real de sus campos y tipos de datos.
print("=== CLIENTE ===");
printjson(db.clientes.findOne());
print("=== ORDEN ===");
printjson(db.ordenes.findOne());
print("=== PRODUCTO ===");
printjson(db.productos.findOne());


// Consulta 2: Filtrado exacto por categoría
// Lista el sku, nombre, marca y stock (excluyendo el _id) de todos los productos
// que pertenecen a la categoría 'Hogar'.
db.productos.find(
    { categoria: "Hogar" },
    { _id: 0, sku: 1, nombre: 1, marca: 1, stock: 1 }
);


// Consulta 3: Operadores relacionales en inventario
// Encuentra todos los productos cuyo stock sea menor o igual a 15 unidades,
// ordenados de menor a mayor stock.
db.productos.find(
    { stock: { $lte: 15 } }
).sort({ stock: 1 });


// Consulta 4: Filtro múltiple con $in
// Obtén todas las órdenes cuyo estado sea 'Cancelada' o 'Devuelta',
// mostrando únicamente _id, id_cliente, estado y total_orden.
db.ordenes.find(
    { estado: { $in: ["Cancelada", "Devuelta"] } },
    { _id: 1, id_cliente: 1, estado: 1, total_orden: 1 }
);


// Consulta 5: Detección de valores nulos
// Cuenta cuántos clientes tienen el campo ciudad igual a null o inexistente,
// y muestra los primeros 5 registros encontrados.
print("Total clientes sin ciudad:", db.clientes.countDocuments({ ciudad: null }));
db.clientes.find({ ciudad: null }).limit(5);


// Consulta 6: Consultas sobre documentos embebidos (Dot Notation)
// Lista el nombre, email y segmento de todos los clientes cuya dirección
// (direccion.pais) corresponda a 'Colombia' o 'Cuba'.
db.clientes.find(
    { "direccion.pais": { $in: ["Colombia", "Cuba"] } },
    { _id: 0, nombre: 1, email: 1, segmento: 1, "direccion.pais": 1 }
);


// Consulta 7: Búsqueda por atributos anidados
// Encuentra todos los productos de color 'Negro' (atributos.color) y talla 'XL'
// (atributos.talla), ordenados descendentemente por atributos.peso_kg.
db.productos.find(
    {
        "atributos.color": "Negro",
        "atributos.talla": "XL"
    }
).sort({ "atributos.peso_kg": -1 });


// Consulta 8: Rangos numéricos y canal de venta
// Recupera las órdenes realizadas por el canal_venta 'Web' cuyo total_orden
// esté estrictamente entre 500 y 1500 dólares.
db.ordenes.find({
    canal_venta: "Web",
    total_orden: { $gt: 500, $lt: 1500 }
});


// Consulta 9: Expresiones regulares ($regex)
// Busca todos los clientes cuyo correo electrónico (email) pertenezca al
// dominio '@example.net' (sin distinguir mayúsculas o minúsculas).
db.clientes.find({
    email: { $regex: /@example\.net$/i }
});


// Consulta 10: Paginación y Top-N básico
// Obtén las 10 órdenes con mayor tiempo_entrega_dias, mostrando _id,
// canal_venta, estado y tiempo_entrega_dias.
db.ordenes.find(
    {},
    { _id: 1, canal_venta: 1, estado: 1, tiempo_entrega_dias: 1 }
).sort({ tiempo_entrega_dias: -1 }).limit(10);


// ============================================================================
// NIVEL 2: MEDIO (Consultas en Arreglos, Fechas y Pipelines de Agregación Básicos)
// ============================================================================

// Consulta 11: Filtrado de fechas con ISODate
// Encuentra todas las órdenes realizadas durante el primer trimestre del año 2026
// (entre 2026-01-01 y 2026-03-31), mostrando el total de órdenes encontradas.
print("Total órdenes Q1 2026:", db.ordenes.countDocuments({
    fecha_orden: {
        $gte: ISODate("2026-01-01T00:00:00Z"),
        $lte: ISODate("2026-03-31T23:59:59Z")
    }
}));
db.ordenes.find({
    fecha_orden: {
        $gte: ISODate("2026-01-01T00:00:00Z"),
        $lte: ISODate("2026-03-31T23:59:59Z")
    }
});


// Consulta 12: Consultas sobre arreglos con $size
// Identifica las órdenes que contienen exactamente 3 productos distintos en su
// arreglo items y cuyo método de pago sea 'Tarjeta'.
db.ordenes.find({
    items: { $size: 3 },
    metodo_pago: "Tarjeta"
});


// Consulta 13: Uso de $elemMatch en ítems de orden
// Busca las órdenes donde al menos un ítem dentro de items tenga una cantidad
// mayor o igual a 5 unidades y un precio_unit superior a 100.
db.ordenes.find({
    items: {
        $elemMatch: {
            cantidad: { $gte: 5 },
            precio_unit: { $gt: 100 }
        }
    }
});


// Consulta 14: Agregación básica — Ventas por canal y estado
// Utiliza aggregate() para calcular el número total de órdenes, el ingreso total
// ($sum de total_orden) y el ticket promedio ($avg) agrupados por canal_venta y estado.
db.ordenes.aggregate([
    {
        $group: {
            _id: { canal: "$canal_venta", estado: "$estado" },
            total_ordenes: { $sum: 1 },
            ingreso_total: { $sum: "$total_orden" },
            ticket_promedio: { $avg: "$total_orden" }
        }
    },
    { $sort: { ingreso_total: -1 } }
]);


// Consulta 15: Distribución geográfica de clientes
// Agrupa la colección clientes por direccion.pais y segmento para obtener el
// conteo de clientes en cada combinación, ordenado de mayor a menor cantidad.
db.clientes.aggregate([
    {
        $group: {
            _id: { pais: "$direccion.pais", segmento: "$segmento" },
            total_clientes: { $sum: 1 }
        }
    },
    { $sort: { total_clientes: -1 } }
]);


// Consulta 16: Descomposición de arreglos con $unwind
// Descompone el arreglo items de las órdenes (excluyendo las 'Cancelada') para
// calcular las 10 referencias (id_producto) más vendidas según la suma total de cantidad.
db.ordenes.aggregate([
    { $match: { estado: { $ne: "Cancelada" } } },
    { $unwind: "$items" },
    {
        $group: {
            _id: "$items.id_producto",
            unidades_vendidas: { $sum: "$items.cantidad" }
        }
    },
    { $sort: { unidades_vendidas: -1 } },
    { $limit: 10 }
]);


// Consulta 17: Tiempos de entrega por método de pago
// Calcula el tiempo de entrega mínimo, promedio y máximo (tiempo_entrega_dias)
// por cada metodo_pago, considerando únicamente órdenes entregadas (no canceladas).
db.ordenes.aggregate([
    { $match: { estado: { $ne: "Cancelada" } } },
    {
        $group: {
            _id: "$metodo_pago",
            entrega_minima: { $min: "$tiempo_entrega_dias" },
            entrega_promedio: { $avg: "$tiempo_entrega_dias" },
            entrega_maxima: { $max: "$tiempo_entrega_dias" }
        }
    },
    { $sort: { entrega_promedio: 1 } }
]);


// Consulta 18: Auditoría de calidad de datos en reseñas
// Calcula qué porcentaje de las órdenes totales tienen el campo resena en null
// frente a las que sí tienen una reseña registrada (usa $cond dentro de $group).
db.ordenes.aggregate([
    {
        $group: {
            _id: null,
            total_ordenes: { $sum: 1 },
            sin_resena: {
                $sum: { $cond: [{ $eq: ["$resena", null] }, 1, 0] }
            },
            con_resena: {
                $sum: { $cond: [{ $ne: ["$resena", null] }, 1, 0] }
            }
        }
    },
    {
        $project: {
            _id: 0,
            total_ordenes: 1,
            sin_resena: 1,
            con_resena: 1,
            pct_sin_resena: {
                $round: [{ $multiply: [{ $divide: ["$sin_resena", "$total_ordenes"] }, 100] }, 2]
            },
            pct_con_resena: {
                $round: [{ $multiply: [{ $divide: ["$con_resena", "$total_ordenes"] }, 100] }, 2]
            }
        }
    }
]);


// Consulta 19: Antigüedad de clientes por año de registro
// Extrae el año de fecha_registro ($year) en la colección clientes y cuenta
// cuántos clientes se registraron por año, ordenando cronológicamente.
db.clientes.aggregate([
    {
        $group: {
            _id: { $year: { $toDate: "$fecha_registro" } },
            clientes_registrados: { $sum: 1 }
        }
    },
    { $sort: { _id: 1 } }
]);


// Consulta 20: Valorización de inventario por categoría
// Calcula el stock total disponible y el número de SKUs distintos por categoria
// en productos, filtrando solo categorías con más de 500 unidades en stock.
db.productos.aggregate([
    {
        $group: {
            _id: "$categoria",
            stock_total: { $sum: "$stock" },
            skus_distintos: { $sum: 1 }
        }
    },
    { $match: { stock_total: { $gt: 500 } } },
    { $sort: { stock_total: -1 } }
]);


// ============================================================================
// NIVEL 3: ALTO (Cruces con $lookup, Limpieza de Tipos y Análisis Multidimensional)
// ============================================================================

// Consulta 21: Limpieza de precio_base y cálculo de valor real de inventario
// En productos, precio_base está como texto con símbolo $ (ej. "$47.38").
// Limpia el símbolo $, conviértelo a número ($toDouble) y calcula el valor
// monetario total del inventario (precio_numerico * stock) por categoria.
db.productos.aggregate([
    {
        $addFields: {
            precio_numerico: {
                $toDouble: {
                    $replaceAll: {
                        input: { $toString: "$precio_base" },
                        find: "$",
                        replacement: ""
                    }
                }
            }
        }
    },
    {
        $group: {
            _id: "$categoria",
            valor_inventario: {
                $sum: { $multiply: ["$precio_numerico", "$stock"] }
            },
            unidades_totales: { $sum: "$stock" }
        }
    },
    {
        $project: {
            _id: 1,
            unidades_totales: 1,
            valor_inventario: { $round: ["$valor_inventario", 2] }
        }
    },
    { $sort: { valor_inventario: -1 } }
]);


// Consulta 22: Cruce $lookup entre Órdenes y Clientes
// Une ordenes con clientes (id_cliente -> _id) para calcular el gasto total
// acumulado y la cantidad de órdenes por segmento de cliente, excluyendo 'Cancelada'.
db.ordenes.aggregate([
    { $match: { estado: { $ne: "Cancelada" } } },
    {
        $lookup: {
            from: "clientes",
            localField: "id_cliente",
            foreignField: "_id",
            as: "cliente"
        }
    },
    { $unwind: "$cliente" },
    {
        $group: {
            _id: "$cliente.segmento",
            cantidad_ordenes: { $sum: 1 },
            gasto_acumulado: { $sum: "$total_orden" }
        }
    },
    {
        $project: {
            _id: 1,
            cantidad_ordenes: 1,
            gasto_acumulado: { $round: ["$gasto_acumulado", 2] }
        }
    },
    { $sort: { gasto_acumulado: -1 } }
]);


// Consulta 23: Ingresos reales por Categoría de Producto
// Realiza un $unwind de ordenes.items, haz un $lookup hacia productos
// (items.id_producto -> _id) y calcula los ingresos brutos (cantidad * precio_unit)
// y unidades vendidas por categoria y marca.
db.ordenes.aggregate([
    { $match: { estado: { $ne: "Cancelada" } } },
    { $unwind: "$items" },
    {
        $lookup: {
            from: "productos",
            localField: "items.id_producto",
            foreignField: "_id",
            as: "prod"
        }
    },
    { $unwind: "$prod" },
    {
        $group: {
            _id: { categoria: "$prod.categoria", marca: "$prod.marca" },
            unidades_vendidas: { $sum: "$items.cantidad" },
            ingresos_brutos: {
                $sum: { $multiply: ["$items.cantidad", "$items.precio_unit"] }
            }
        }
    },
    {
        $project: {
            _id: 1,
            unidades_vendidas: 1,
            ingresos_brutos: { $round: ["$ingresos_brutos", 2] }
        }
    },
    { $sort: { ingresos_brutos: -1 } }
]);


// Consulta 24: Top 10 Clientes VIP (Pareto de ingresos)
// Identifica los 10 clientes con mayor facturación histórica (órdenes válidas),
// mostrando _id, nombre, email, direccion.pais, número de órdenes, ticket promedio y gasto total.
db.ordenes.aggregate([
    { $match: { estado: { $nin: ["Cancelada", "Devuelta"] } } },
    {
        $group: {
            _id: "$id_cliente",
            numero_ordenes: { $sum: 1 },
            ticket_promedio: { $avg: "$total_orden" },
            gasto_total: { $sum: "$total_orden" }
        }
    },
    { $sort: { gasto_total: -1 } },
    { $limit: 10 },
    {
        $lookup: {
            from: "clientes",
            localField: "_id",
            foreignField: "_id",
            as: "info"
        }
    },
    { $unwind: "$info" },
    {
        $project: {
            _id: 1,
            nombre: "$info.nombre",
            email: "$info.email",
            pais: "$info.direccion.pais",
            numero_ordenes: 1,
            ticket_promedio: { $round: ["$ticket_promedio", 2] },
            gasto_total: { $round: ["$gasto_total", 2] }
        }
    }
]);


// Consulta 25: Detección de discrepancias de precios (precio_unit vs precio_base)
// Cruza ordenes (desempaquetando items) con productos, convierte precio_base a número
// y detecta los ítems vendidos donde precio_unit difiere en más de un 20% respecto al precio_base.
db.ordenes.aggregate([
    { $unwind: "$items" },
    {
        $lookup: {
            from: "productos",
            localField: "items.id_producto",
            foreignField: "_id",
            as: "prod"
        }
    },
    { $unwind: "$prod" },
    {
        $addFields: {
            precio_base_num: {
                $toDouble: {
                    $replaceAll: {
                        input: { $toString: "$prod.precio_base" },
                        find: "$",
                        replacement: ""
                    }
                }
            }
        }
    },
    {
        $addFields: {
            pct_diferencia: {
                $cond: [
                    { $gt: ["$precio_base_num", 0] },
                    {
                        $multiply: [
                            {
                                $divide: [
                                    { $abs: { $subtract: ["$items.precio_unit", "$precio_base_num"] } },
                                    "$precio_base_num"
                                ]
                            },
                            100
                        ]
                    },
                    0
                ]
            }
        }
    },
    { $match: { pct_diferencia: { $gt: 20 } } },
    {
        $project: {
            id_orden: "$_id",
            sku: "$prod.sku",
            nombre_producto: "$prod.nombre",
            precio_base_num: 1,
            precio_vendido: "$items.precio_unit",
            pct_diferencia: { $round: ["$pct_diferencia", 2] }
        }
    }
]);


// Consulta 26: Análisis de productos sin rotación (Left Anti-Join)
// Utiliza $lookup desde productos hacia ordenes para identificar todos los productos
// (_id, sku, nombre, categoria, stock) que nunca han sido incluidos en ninguna orden.
db.productos.aggregate([
    {
        $lookup: {
            from: "ordenes",
            localField: "_id",
            foreignField: "items.id_producto",
            as: "ordenes_asociadas"
        }
    },
    { $match: { ordenes_asociadas: { $size: 0 } } },
    {
        $project: {
            _id: 1,
            sku: 1,
            nombre: 1,
            categoria: 1,
            stock: 1
        }
    }
]);


// Consulta 27: Tasa de cancelación por país y canal de venta
// Une ordenes con clientes y calcula, para cada direccion.pais y canal_venta,
// el total de órdenes, el total de órdenes 'Cancelada' y el porcentaje de cancelación.
db.ordenes.aggregate([
    {
        $lookup: {
            from: "clientes",
            localField: "id_cliente",
            foreignField: "_id",
            as: "cliente"
        }
    },
    { $unwind: "$cliente" },
    {
        $group: {
            _id: {
                pais: "$cliente.direccion.pais",
                canal_venta: "$canal_venta"
            },
            total_ordenes: { $sum: 1 },
            total_canceladas: {
                $sum: { $cond: [{ $eq: ["$estado", "Cancelada"] }, 1, 0] }
            }
        }
    },
    {
        $project: {
            _id: 1,
            total_ordenes: 1,
            total_canceladas: 1,
            pct_cancelacion: {
                $round: [
                    { $multiply: [{ $divide: ["$total_canceladas", "$total_ordenes"] }, 100] },
                    2
                ]
            }
        }
    },
    { $sort: { pct_cancelacion: -1 } }
]);


// Consulta 28: Análisis de estacionalidad mensual (Series de Tiempo)
// Agrupa las órdenes válidas por año y mes ($dateToString con formato "%Y-%m" sobre fecha_orden),
// calculando ingresos totales, número de órdenes y clientes únicos ($addToSet + $size) por mes.
db.ordenes.aggregate([
    { $match: { estado: { $ne: "Cancelada" } } },
    {
        $group: {
            _id: {
                $dateToString: {
                    format: "%Y-%m",
                    date: { $toDate: "$fecha_orden" }
                }
            },
            ingresos_totales: { $sum: "$total_orden" },
            numero_ordenes: { $sum: 1 },
            clientes_set: { $addToSet: "$id_cliente" }
        }
    },
    {
        $project: {
            _id: 1,
            ingresos_totales: { $round: ["$ingresos_totales", 2] },
            numero_ordenes: 1,
            clientes_unicos: { $size: "$clientes_set" }
        }
    },
    { $sort: { _id: 1 } }
]);


// Consulta 29: Perfilamiento físico de envíos por categoría
// Calcula el peso total enviado (items.cantidad * productos.atributos.peso_kg)
// y el tiempo promedio de entrega por categoria de producto.
db.ordenes.aggregate([
    { $match: { estado: { $ne: "Cancelada" } } },
    { $unwind: "$items" },
    {
        $lookup: {
            from: "productos",
            localField: "items.id_producto",
            foreignField: "_id",
            as: "prod"
        }
    },
    { $unwind: "$prod" },
    {
        $group: {
            _id: "$prod.categoria",
            peso_total_kg: {
                $sum: { $multiply: ["$items.cantidad", "$prod.atributos.peso_kg"] }
            },
            tiempo_entrega_promedio: { $avg: "$tiempo_entrega_dias" }
        }
    },
    {
        $project: {
            _id: 1,
            peso_total_kg: { $round: ["$peso_total_kg", 2] },
            tiempo_entrega_promedio: { $round: ["$tiempo_entrega_promedio", 2] }
        }
    },
    { $sort: { peso_total_kg: -1 } }
]);


// Consulta 30: Consultas multifacéticas con $facet
// En una sola ejecución sobre ordenes, utiliza $facet para obtener simultáneamente:
// (a) Top 5 métodos de pago por ingreso,
// (b) Distribución de órdenes por estado, y
// (c) Estadísticas generales (mínimo, promedio, máximo y $stdDevPop) de total_orden.
db.ordenes.aggregate([
    {
        $facet: {
            top_5_metodos_pago: [
                {
                    $group: {
                        _id: "$metodo_pago",
                        ingreso_total: { $sum: "$total_orden" }
                    }
                },
                { $sort: { ingreso_total: -1 } },
                { $limit: 5 }
            ],
            distribucion_por_estado: [
                {
                    $group: {
                        _id: "$estado",
                        total_ordenes: { $sum: 1 }
                    }
                },
                { $sort: { total_ordenes: -1 } }
            ],
            estadisticas_generales: [
                {
                    $group: {
                        _id: null,
                        minimo: { $min: "$total_orden" },
                        promedio: { $avg: "$total_orden" },
                        maximo: { $max: "$total_orden" },
                        desviacion_estandar: { $stdDevPop: "$total_orden" }
                    }
                },
                { $project: { _id: 0 } }
            ]
        }
    }
]);

// ============================================================================
// NIVEL 4: MUY ALTO (Analítica Avanzada, Funciones de Ventana, RFM y ML)
// ============================================================================

// Consulta 31: Funciones de ventana ($setWindowFields) — Ingresos acumulados y ranking
// Calcula los ingresos mensuales totales y utiliza $setWindowFields para obtener:
// (a) el acumulado histórico móvil (running total) de ingresos y
// (b) el promedio móvil de ventas de los últimos 3 meses.
db.ordenes.aggregate([
    { $match: { estado: { $ne: "Cancelada" } } },
    {
        $group: {
            _id: {
                $dateToString: { format: "%Y-%m", date: { $toDate: "$fecha_orden" } }
            },
            ingresos_mes: { $sum: "$total_orden" }
        }
    },
    { $sort: { _id: 1 } },
    {
        $setWindowFields: {
            sortBy: { _id: 1 },
            output: {
                ingresos_acumulados: {
                    $sum: "$ingresos_mes",
                    window: { documents: ["unbounded", "current"] }
                },
                promedio_movil_3m: {
                    $avg: "$ingresos_mes",
                    window: { documents: [-2, 0] }
                }
            }
        }
    },
    {
        $project: {
            mes: "$_id",
            _id: 0,
            ingresos_mes: { $round: ["$ingresos_mes", 2] },
            ingresos_acumulados: { $round: ["$ingresos_acumulados", 2] },
            promedio_movil_3m: { $round: ["$promedio_movil_3m", 2] }
        }
    }
]);


// Consulta 32: Ranking de productos dentro de cada categoría ($denseRank)
// Calcula el ingreso total por producto y utiliza $setWindowFields particionando por categoria
// para asignar un ranking ($denseRank) y el porcentaje que representa sobre el total de su categoría.
db.ordenes.aggregate([
    { $match: { estado: { $ne: "Cancelada" } } },
    { $unwind: "$items" },
    {
        $group: {
            _id: "$items.id_producto",
            ingreso_producto: { $sum: { $multiply: ["$items.cantidad", "$items.precio_unit"] } }
        }
    },
    {
        $lookup: {
            from: "productos",
            localField: "_id",
            foreignField: "_id",
            as: "prod"
        }
    },
    { $unwind: "$prod" },
    {
        $setWindowFields: {
            partitionBy: "$prod.categoria",
            sortBy: { ingreso_producto: -1 },
            output: {
                ranking_categoria: { $denseRank: {} },
                total_categoria: {
                    $sum: "$ingreso_producto",
                    window: { documents: ["unbounded", "unbounded"] }
                }
            }
        }
    },
    {
        $project: {
            _id: 1,
            nombre: "$prod.nombre",
            categoria: "$prod.categoria",
            ranking_categoria: 1,
            ingreso_producto: { $round: ["$ingreso_producto", 2] },
            pct_sobre_categoria: {
                $round: [
                    { $multiply: [{ $divide: ["$ingreso_producto", "$total_categoria"] }, 100] },
                    2
                ]
            }
        }
    },
    { $sort: { categoria: 1, ranking_categoria: 1 } }
]);


// Consulta 33: Segmentación de Clientes RFM (Recency, Frequency, Monetary)
// Sobre órdenes válidas calcula para cada cliente: Recency (días desde última compra hasta fecha máxima
// usando $dateDiff), Frequency (órdenes) y Monetary (gasto total), y clasifica en Alto, Medio, Bajo ($bucket/$switch).
db.ordenes.aggregate([
    { $match: { estado: { $nin: ["Cancelada", "Devuelta"] } } },
    {
        $group: {
            _id: "$id_cliente",
            ultima_compra: { $max: { $toDate: "$fecha_orden" } },
            frequency: { $sum: 1 },
            monetary: { $sum: "$total_orden" }
        }
    },
    {
        $setWindowFields: {
            output: {
                fecha_max_global: {
                    $max: "$ultima_compra",
                    window: { documents: ["unbounded", "unbounded"] }
                }
            }
        }
    },
    {
        $addFields: {
            recency: {
                $dateDiff: {
                    startDate: "$ultima_compra",
                    endDate: "$fecha_max_global",
                    unit: "day"
                }
            }
        }
    },
    {
        $addFields: {
            segmento_rfm: {
                $switch: {
                    branches: [
                        {
                            case: {
                                $and: [
                                    { $lte: ["$recency", 60] },
                                    { $gte: ["$frequency", 3] },
                                    { $gte: ["$monetary", 2000] }
                                ]
                            },
                            then: "Alto"
                        },
                        {
                            case: {
                                $and: [
                                    { $lte: ["$recency", 180] },
                                    { $gte: ["$frequency", 2] }
                                ]
                            },
                            then: "Medio"
                        }
                    ],
                    default: "Bajo"
                }
            }
        }
    },
    {
        $project: {
            _id: 1,
            recency: 1,
            frequency: 1,
            monetary: { $round: ["$monetary", 2] },
            segmento_rfm: 1
        }
    },
    { $sort: { monetary: -1 } }
]);


// Consulta 34: Análisis de Cohortes de Retención por Año de Registro
// Cruza clientes y ordenes para agrupar clientes por año de registro (cohorte) y calcular
// cuántos clientes de esa cohorte realizaron compras en cada año calendario posterior.
db.clientes.aggregate([
    {
        $addFields: {
            cohorte_registro: { $year: { $toDate: "$fecha_registro" } }
        }
    },
    {
        $lookup: {
            from: "ordenes",
            localField: "_id",
            foreignField: "id_cliente",
            as: "ordenes_cliente"
        }
    },
    { $unwind: "$ordenes_cliente" },
    { $match: { "ordenes_cliente.estado": { $ne: "Cancelada" } } },
    {
        $addFields: {
            anio_compra: { $year: { $toDate: "$ordenes_cliente.fecha_orden" } }
        }
    },
    {
        $group: {
            _id: {
                cohorte_registro: "$cohorte_registro",
                anio_compra: "$anio_compra"
            },
            clientes_activos_set: { $addToSet: "$_id" }
        }
    },
    {
        $project: {
            _id: 0,
            cohorte_registro: "$_id.cohorte_registro",
            anio_compra: "$_id.anio_compra",
            clientes_retenidos: { $size: "$clientes_activos_set" }
        }
    },
    { $sort: { cohorte_registro: 1, anio_compra: 1 } }
]);


// Consulta 35: Market Basket Analysis (Pares de productos comprados juntos)
// En órdenes con 2 o más ítems distintos, genera combinaciones de pares de id_producto
// comprados en la misma orden ($reduce o doble $unwind con prodA < prodB) para hallar los 10 pares más frecuentes.
db.ordenes.aggregate([
    { $match: { estado: { $ne: "Cancelada" }, "items.1": { $exists: true } } },
    {
        $project: {
            productos_unicos: {
                $setUnion: [
                    { $map: { input: "$items", as: "it", in: "$$it.id_producto" } },
                    []
                ]
            }
        }
    },
    { $unwind: "$productos_unicos" },
    {
        $group: {
            _id: "$_id",
            prodsA: { $push: "$productos_unicos" },
            prodsB: { $push: "$productos_unicos" }
        }
    },
    { $unwind: "$prodsA" },
    { $unwind: "$prodsB" },
    { $match: { $expr: { $lt: ["$prodsA", "$prodsB"] } } },
    {
        $group: {
            _id: { producto_A: "$prodsA", producto_B: "$prodsB" },
            frecuencia_conjunta: { $sum: 1 }
        }
    },
    { $sort: { frecuencia_conjunta: -1 } },
    { $limit: 10 }
]);


// Consulta 36: Tiempo promedio entre compras sucesivas por cliente (Inter-purchase Time)
// Ordena las compras de cada cliente cronológicamente y usa $setWindowFields con $shift
// para obtener la fecha de la orden anterior, calculando el promedio de días entre compras.
db.ordenes.aggregate([
    { $match: { estado: { $ne: "Cancelada" } } },
    {
        $addFields: {
            fecha_dt: { $toDate: "$fecha_orden" }
        }
    },
    {
        $setWindowFields: {
            partitionBy: "$id_cliente",
            sortBy: { fecha_dt: 1 },
            output: {
                fecha_anterior: {
                    $shift: { output: "$fecha_dt", by: -1 }
                }
            }
        }
    },
    { $match: { fecha_anterior: { $ne: null } } },
    {
        $addFields: {
            dias_entre_compras: {
                $dateDiff: {
                    startDate: "$fecha_anterior",
                    endDate: "$fecha_dt",
                    unit: "day"
                }
            }
        }
    },
    {
        $group: {
            _id: "$id_cliente",
            recompras_analizadas: { $sum: 1 },
            promedio_dias_entre_compras: { $avg: "$dias_entre_compras" }
        }
    },
    {
        $project: {
            _id: 1,
            recompras_analizadas: 1,
            promedio_dias_entre_compras: { $round: ["$promedio_dias_entre_compras", 2] }
        }
    },
    { $sort: { recompras_analizadas: -1 } }
]);


// Consulta 37: Detección de anomalías en órdenes (Z-Score por segmento)
// Calcula la media y desviación estándar de total_orden por segmento de cliente y etiqueta
// como 'Anomalía' aquellas órdenes cuyo total_orden supere en más de 2.5 desviaciones estándar la media.
db.ordenes.aggregate([
    {
        $lookup: {
            from: "clientes",
            localField: "id_cliente",
            foreignField: "_id",
            as: "cliente"
        }
    },
    { $unwind: "$cliente" },
    {
        $setWindowFields: {
            partitionBy: "$cliente.segmento",
            output: {
                media_segmento: {
                    $avg: "$total_orden",
                    window: { documents: ["unbounded", "unbounded"] }
                },
                std_segmento: {
                    $stdDevPop: "$total_orden",
                    window: { documents: ["unbounded", "unbounded"] }
                }
            }
        }
    },
    {
        $addFields: {
            z_score: {
                $cond: [
                    { $gt: ["$std_segmento", 0] },
                    { $divide: [{ $subtract: ["$total_orden", "$media_segmento"] }, "$std_segmento"] },
                    0
                ]
            }
        }
    },
    {
        $addFields: {
            clasificacion: {
                $cond: [{ $gt: ["$z_score", 2.5] }, "Anomalía", "Normal"]
            }
        }
    },
    { $match: { clasificacion: "Anomalía" } },
    {
        $project: {
            _id: 1,
            id_cliente: 1,
            segmento: "$cliente.segmento",
            total_orden: 1,
            media_segmento: { $round: ["$media_segmento", 2] },
            z_score: { $round: ["$z_score", 2] },
            clasificacion: 1
        }
    },
    { $sort: { z_score: -1 } }
]);


// Consulta 38: Auditoría de integridad referencial y consistencia financiera
// Verifica en un solo pipeline si existen: (a) órdenes cuyo total_orden no coincida con la suma
// de cantidad * precio_unit de sus items (tolerancia > 0.01), y (b) órdenes cuyo id_cliente no exista en clientes.
db.ordenes.aggregate([
    {
        $addFields: {
            suma_calculada: {
                $reduce: {
                    input: { $ifNull: ["$items", []] },
                    initialValue: 0,
                    in: {
                        $add: [
                            "$$value",
                            { $multiply: ["$$this.cantidad", "$$this.precio_unit"] }
                        ]
                    }
                }
            }
        }
    },
    {
        $lookup: {
            from: "clientes",
            localField: "id_cliente",
            foreignField: "_id",
            as: "cliente_doc"
        }
    },
    {
        $addFields: {
            discrepancia_financiera: {
                $gt: [{ $abs: { $subtract: ["$total_orden", "$suma_calculada"] } }, 0.01]
            },
            cliente_huerfano: {
                $eq: [{ $size: "$cliente_doc" }, 0]
            }
        }
    },
    {
        $match: {
            $or: [
                { discrepancia_financiera: true },
                { cliente_huerfano: true }
            ]
        }
    },
    {
        $project: {
            _id: 1,
            id_cliente: 1,
            total_orden: 1,
            suma_calculada: { $round: ["$suma_calculada", 2] },
            discrepancia_financiera: 1,
            cliente_huerfano: 1
        }
    }
]);


// Consulta 39: Análisis de elasticidad y descuento implícito
// Para cada producto, compara el precio_unit efectivo frente a su precio_base limpio,
// calculando el descuento promedio otorgado ((precio_base - precio_unit) / precio_base) y su correlación con unidades vendidas.
db.ordenes.aggregate([
    { $match: { estado: { $ne: "Cancelada" } } },
    { $unwind: "$items" },
    {
        $lookup: {
            from: "productos",
            localField: "items.id_producto",
            foreignField: "_id",
            as: "prod"
        }
    },
    { $unwind: "$prod" },
    {
        $addFields: {
            precio_base_num: {
                $toDouble: {
                    $replaceAll: {
                        input: { $toString: "$prod.precio_base" },
                        find: "$",
                        replacement: ""
                    }
                }
            }
        }
    },
    {
        $addFields: {
            descuento_pct: {
                $cond: [
                    { $gt: ["$precio_base_num", 0] },
                    {
                        $multiply: [
                            {
                                $divide: [
                                    { $subtract: ["$precio_base_num", "$items.precio_unit"] },
                                    "$precio_base_num"
                                ]
                            },
                            100
                        ]
                    },
                    0
                ]
            }
        }
    },
    {
        $group: {
            _id: "$prod._id",
            sku: { $first: "$prod.sku" },
            nombre: { $first: "$prod.nombre" },
            precio_base: { $first: "$precio_base_num" },
            precio_venta_promedio: { $avg: "$items.precio_unit" },
            descuento_promedio_pct: { $avg: "$descuento_pct" },
            unidades_vendidas_totales: { $sum: "$items.cantidad" }
        }
    },
    {
        $project: {
            _id: 1,
            sku: 1,
            nombre: 1,
            precio_base: 1,
            precio_venta_promedio: { $round: ["$precio_venta_promedio", 2] },
            descuento_promedio_pct: { $round: ["$descuento_promedio_pct", 2] },
            unidades_vendidas_totales: 1
        }
    },
    { $sort: { descuento_promedio_pct: -1 } }
]);


// Consulta 40: Ingeniería de Características (ABT) para Modelo Predictivo
// Genera un dataset a nivel de cliente (_id) con variables demográficas (segmento, pais, antiguedad_dias),
// transaccionales (total_ordenes, tasa_cancelacion, gasto_total, ticket_promedio, tiempo_entrega_promedio),
// de diversidad (categorias_distintas_compradas, canal_preferido) y churn_flag (1 si >180 días sin comprar, 0 si no).
db.clientes.aggregate([
    {
        $lookup: {
            from: "ordenes",
            localField: "_id",
            foreignField: "id_cliente",
            as: "ordenes"
        }
    },
    {
        $unwind: {
            path: "$ordenes",
            preserveNullAndEmptyArrays: true
        }
    },
    {
        $unwind: {
            path: "$ordenes.items",
            preserveNullAndEmptyArrays: true
        }
    },
    {
        $lookup: {
            from: "productos",
            localField: "ordenes.items.id_producto",
            foreignField: "_id",
            as: "producto_info"
        }
    },
    {
        $unwind: {
            path: "$producto_info",
            preserveNullAndEmptyArrays: true
        }
    },
    {
        $group: {
            _id: {
                id_cliente: "$_id",
                id_orden: "$ordenes._id"
            },
            segmento: { $first: "$segmento" },
            pais: { $first: "$direccion.pais" },
            fecha_registro: { $first: "$fecha_registro" },
            fecha_orden: { $first: "$ordenes.fecha_orden" },
            estado: { $first: "$ordenes.estado" },
            total_orden: { $first: "$ordenes.total_orden" },
            tiempo_entrega: { $first: "$ordenes.tiempo_entrega_dias" },
            canal_venta: { $first: "$ordenes.canal_venta" },
            categorias_orden: { $addToSet: "$producto_info.categoria" }
        }
    },
    {
        $group: {
            _id: "$_id.id_cliente",
            segmento: { $first: "$segmento" },
            pais: { $first: "$pais" },
            fecha_registro: { $first: "$fecha_registro" },
            total_ordenes: {
                $sum: { $cond: [{ $ne: ["$_id.id_orden", null] }, 1, 0] }
            },
            ordenes_canceladas: {
                $sum: { $cond: [{ $eq: ["$estado", "Cancelada"] }, 1, 0] }
            },
            gasto_total: {
                $sum: {
                    $cond: [
                        { $and: [{ $ne: ["$_id.id_orden", null] }, { $ne: ["$estado", "Cancelada"] }] },
                        "$total_orden",
                        0
                    ]
                }
            },
            ticket_promedio: {
                $avg: {
                    $cond: [
                        { $and: [{ $ne: ["$_id.id_orden", null] }, { $ne: ["$estado", "Cancelada"] }] },
                        "$total_orden",
                        null
                    ]
                }
            },
            tiempo_entrega_promedio: { $avg: "$tiempo_entrega" },
            ultima_compra: { $max: { $toDate: "$fecha_orden" } },
            canales_lista: { $push: "$canal_venta" },
            categorias_arrays: { $push: "$categorias_orden" }
        }
    },
    {
        $addFields: {
            todas_categorias: {
                $reduce: {
                    input: "$categorias_arrays",
                    initialValue: [],
                    in: { $setUnion: ["$$value", "$$this"] }
                }
            },
            dias_sin_comprar: {
                $cond: [
                    { $ne: ["$ultima_compra", null] },
                    {
                        $dateDiff: {
                            startDate: "$ultima_compra",
                            endDate: "$$NOW",
                            unit: "day"
                        }
                    },
                    999
                ]
            }
        }
    },
    {
        $project: {
            _id: 1,
            segmento: 1,
            pais: 1,
            antiguedad_dias: {
                $dateDiff: {
                    startDate: { $toDate: "$fecha_registro" },
                    endDate: "$$NOW",
                    unit: "day"
                }
            },
            total_ordenes: 1,
            tasa_cancelacion: {
                $cond: [
                    { $gt: ["$total_ordenes", 0] },
                    { $round: [{ $divide: ["$ordenes_canceladas", "$total_ordenes"] }, 4] },
                    0
                ]
            },
            gasto_total: { $round: ["$gasto_total", 2] },
            ticket_promedio: { $round: [{ $ifNull: ["$ticket_promedio", 0] }, 2] },
            tiempo_entrega_promedio: { $round: [{ $ifNull: ["$tiempo_entrega_promedio", 0] }, 2] },
            categorias_distintas_compradas: { $size: "$todas_categorias" },
            canal_preferido: { $ifNull: [{ $arrayElemAt: ["$canales_lista", 0] }, "Sin Compras"] },
            churn_flag: {
                $cond: [{ $gt: ["$dias_sin_comprar", 180] }, 1, 0]
            }
        }
    },
    { $sort: { gasto_total: -1 } }
]);
