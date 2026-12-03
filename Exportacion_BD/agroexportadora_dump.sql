-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: agroexportadora
-- ------------------------------------------------------
-- Server version	8.0.46
CREATE DATABASE IF NOT EXISTS agroexportadora;
USE agroexportadora;
/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `acta_inspeccion`
--

DROP TABLE IF EXISTS `acta_inspeccion`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `acta_inspeccion` (
  `id_acta` int unsigned NOT NULL AUTO_INCREMENT,
  `dni` char(8) DEFAULT NULL,
  `id_lote` int unsigned DEFAULT NULL,
  `fecha_inspeccion` date NOT NULL,
  `resultado` varchar(50) NOT NULL,
  `observaciones` varchar(250) DEFAULT NULL,
  PRIMARY KEY (`id_acta`),
  KEY `fk_acta_inspector` (`dni`),
  KEY `idx_acta_lote` (`id_lote`),
  CONSTRAINT `fk_acta_inspector` FOREIGN KEY (`dni`) REFERENCES `inspector` (`dni`),
  CONSTRAINT `fk_acta_lote` FOREIGN KEY (`id_lote`) REFERENCES `lote_agricola` (`id_lote`),
  CONSTRAINT `acta_inspeccion_chk_1` CHECK ((`resultado` in (_utf8mb4'Aprobado',_utf8mb4'Observado',_utf8mb4'Rechazado')))
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `acta_inspeccion`
--

LOCK TABLES `acta_inspeccion` WRITE;
/*!40000 ALTER TABLE `acta_inspeccion` DISABLE KEYS */;
INSERT INTO `acta_inspeccion` VALUES (1,'70123456',1,'2026-10-05','Aprobado','Sin presencia de plagas'),(2,'70123457',3,'2026-10-20','Aprobado','Cumple requisitos orgánicos'),(3,'70123458',2,'2026-11-02','Observado','Se recomienda segundo control en 7 días'),(4,'70123459',4,'2026-11-03','Aprobado','Riego adecuado'),(5,'70123460',5,'2026-11-04','Aprobado','Trazabilidad verificada');
/*!40000 ALTER TABLE `acta_inspeccion` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `caja`
--

DROP TABLE IF EXISTS `caja`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `caja` (
  `id_caja` int unsigned NOT NULL AUTO_INCREMENT,
  `id_pallet` int unsigned DEFAULT NULL,
  `id_ticket` int unsigned DEFAULT NULL,
  `peso` decimal(8,2) NOT NULL,
  `tipo_empaque` varchar(50) NOT NULL,
  PRIMARY KEY (`id_caja`),
  KEY `idx_caja_pallet` (`id_pallet`),
  KEY `idx_caja_ticket` (`id_ticket`),
  CONSTRAINT `fk_caja_pallet` FOREIGN KEY (`id_pallet`) REFERENCES `pallet` (`id_pallet`),
  CONSTRAINT `fk_caja_ticket` FOREIGN KEY (`id_ticket`) REFERENCES `ticket_acopio` (`id_ticket`),
  CONSTRAINT `caja_chk_1` CHECK ((`peso` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `caja`
--

LOCK TABLES `caja` WRITE;
/*!40000 ALTER TABLE `caja` DISABLE KEYS */;
INSERT INTO `caja` VALUES (1,1,1,4.00,'Caja de cartón 4 kg'),(2,1,1,4.00,'Caja de cartón 4 kg'),(3,1,4,4.00,'Caja de cartón 4 kg'),(4,2,4,4.00,'Caja de cartón 4 kg'),(5,3,3,1.00,'Clamshell 125 g x 8'),(6,3,3,1.00,'Clamshell 125 g x 8'),(7,4,2,4.00,'Caja de cartón 4 kg'),(8,4,5,8.00,'Caja de cartón 8 kg');
/*!40000 ALTER TABLE `caja` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `certificacion`
--

DROP TABLE IF EXISTS `certificacion`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `certificacion` (
  `id_certificacion` int unsigned NOT NULL AUTO_INCREMENT,
  `codigo_catastral` varchar(50) DEFAULT NULL,
  `nombre` varchar(100) NOT NULL,
  `tipo` varchar(50) NOT NULL,
  `fecha_emision` date NOT NULL,
  `fecha_caducidad` date NOT NULL,
  PRIMARY KEY (`id_certificacion`),
  KEY `idx_certificacion_codigo_catastral` (`codigo_catastral`),
  CONSTRAINT `fk_certificacion_parcela` FOREIGN KEY (`codigo_catastral`) REFERENCES `parcela` (`codigo_catastral`),
  CONSTRAINT `chk_fecha_caducidad` CHECK ((`fecha_caducidad` >= `fecha_emision`))
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `certificacion`
--

LOCK TABLES `certificacion` WRITE;
/*!40000 ALTER TABLE `certificacion` DISABLE KEYS */;
INSERT INTO `certificacion` VALUES (1,'PARC-001','GlobalG.A.P.','Buenas Prácticas Agrícolas','2026-01-15','2027-01-15'),(2,'PARC-002','SENASA Perú','Sanitaria','2026-02-10','2027-02-10'),(3,'PARC-003','USDA Organic','Orgánica','2026-03-05','2027-03-05'),(4,'PARC-004','GlobalG.A.P.','Buenas Prácticas Agrícolas','2026-04-20','2027-04-20'),(5,'PARC-005','Rainforest Alliance','Sostenibilidad','2026-05-12','2027-05-12');
/*!40000 ALTER TABLE `certificacion` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `contenedor_maritimo`
--

DROP TABLE IF EXISTS `contenedor_maritimo`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `contenedor_maritimo` (
  `id_contenedor` int unsigned NOT NULL AUTO_INCREMENT,
  `id_embarque` int unsigned DEFAULT NULL,
  `puerto_salida` varchar(50) NOT NULL,
  `temperatura_reefer` decimal(5,2) NOT NULL,
  `puerto_destino` varchar(50) NOT NULL,
  `naviera` varchar(50) NOT NULL,
  PRIMARY KEY (`id_contenedor`),
  KEY `idx_contenedor_embarque` (`id_embarque`),
  CONSTRAINT `fk_contenedor_embarque` FOREIGN KEY (`id_embarque`) REFERENCES `embarque` (`id_embarque`),
  CONSTRAINT `contenedor_maritimo_chk_1` CHECK ((`temperatura_reefer` between -(30.00) and 30.00))
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `contenedor_maritimo`
--

LOCK TABLES `contenedor_maritimo` WRITE;
/*!40000 ALTER TABLE `contenedor_maritimo` DISABLE KEYS */;
INSERT INTO `contenedor_maritimo` VALUES (1,1,'Callao',5.00,'Filadelfia','Maersk'),(2,1,'Callao',3.50,'Filadelfia','MSC'),(3,2,'Callao',4.00,'Róterdam','Hapag-Lloyd');
/*!40000 ALTER TABLE `contenedor_maritimo` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `descarte`
--

DROP TABLE IF EXISTS `descarte`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `descarte` (
  `id_descarte` int unsigned NOT NULL AUTO_INCREMENT,
  `peso_descarte` decimal(10,2) NOT NULL,
  `causa` varchar(150) NOT NULL,
  `porcentaje_descarte` decimal(5,2) NOT NULL,
  PRIMARY KEY (`id_descarte`),
  CONSTRAINT `chk_peso_descarte` CHECK ((`peso_descarte` >= 0)),
  CONSTRAINT `chk_porcentaje_descarte` CHECK ((`porcentaje_descarte` between 0 and 100))
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `descarte`
--

LOCK TABLES `descarte` WRITE;
/*!40000 ALTER TABLE `descarte` DISABLE KEYS */;
INSERT INTO `descarte` VALUES (1,120.50,'Daño mecánico en transporte',2.41),(2,95.00,'Fruta sobremadura',3.17),(3,60.00,'Calibre fuera de rango',4.00),(4,180.00,'Manchas por sol',3.13),(5,75.25,'Daño por insectos',1.95);
/*!40000 ALTER TABLE `descarte` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `embarque`
--

DROP TABLE IF EXISTS `embarque`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `embarque` (
  `id_embarque` int unsigned NOT NULL AUTO_INCREMENT,
  `fecha_entrega` date NOT NULL,
  `fecha_salida` date NOT NULL,
  `destino_pais` varchar(100) NOT NULL,
  PRIMARY KEY (`id_embarque`),
  CONSTRAINT `chk_fecha_salida` CHECK ((`fecha_salida` >= `fecha_entrega`))
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `embarque`
--

LOCK TABLES `embarque` WRITE;
/*!40000 ALTER TABLE `embarque` DISABLE KEYS */;
INSERT INTO `embarque` VALUES (1,'2026-11-10','2026-11-15','Estados Unidos'),(2,'2026-11-12','2026-11-20','Países Bajos');
/*!40000 ALTER TABLE `embarque` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inspector`
--

DROP TABLE IF EXISTS `inspector`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inspector` (
  `dni` char(8) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `especialidad` varchar(50) NOT NULL,
  `telefono` char(9) NOT NULL,
  PRIMARY KEY (`dni`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inspector`
--

LOCK TABLES `inspector` WRITE;
/*!40000 ALTER TABLE `inspector` DISABLE KEYS */;
INSERT INTO `inspector` VALUES ('70123456','Roberto Sánchez','Control de Plagas','999888771'),('70123457','Elena Castro','Certificación Orgánica','999888772'),('70123458','Miguel Vargas','Calidad Frutícola','999888773'),('70123459','Carmen Rosa','Suelos y Riego','999888774'),('70123460','Jorge Luna','Trazabilidad','999888775');
/*!40000 ALTER TABLE `inspector` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `jaba_bin`
--

DROP TABLE IF EXISTS `jaba_bin`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `jaba_bin` (
  `id_jaba` int unsigned NOT NULL AUTO_INCREMENT,
  `id_ticket` int unsigned DEFAULT NULL,
  `peso` decimal(8,2) NOT NULL,
  PRIMARY KEY (`id_jaba`),
  KEY `fk_jaba_ticket` (`id_ticket`),
  CONSTRAINT `fk_jaba_ticket` FOREIGN KEY (`id_ticket`) REFERENCES `ticket_acopio` (`id_ticket`),
  CONSTRAINT `jaba_bin_chk_1` CHECK ((`peso` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `jaba_bin`
--

LOCK TABLES `jaba_bin` WRITE;
/*!40000 ALTER TABLE `jaba_bin` DISABLE KEYS */;
INSERT INTO `jaba_bin` VALUES (1,1,20.00),(2,1,20.00),(3,1,19.50),(4,2,18.00),(5,2,18.50),(6,3,5.00),(7,3,5.00),(8,4,25.00),(9,4,24.50),(10,5,10.00),(11,5,10.00);
/*!40000 ALTER TABLE `jaba_bin` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lote_agricola`
--

DROP TABLE IF EXISTS `lote_agricola`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lote_agricola` (
  `id_lote` int unsigned NOT NULL AUTO_INCREMENT,
  `codigo_catastral` varchar(50) DEFAULT NULL,
  `id_producto` int unsigned DEFAULT NULL,
  `cultivo` varchar(50) NOT NULL,
  `fecha_siembra` date NOT NULL,
  `edad_plantas` int unsigned NOT NULL,
  `rendimiento_estimado` decimal(10,2) NOT NULL,
  `estado_fitosanitario` varchar(50) NOT NULL DEFAULT 'En evaluación',
  `fecha_planificacion_cosecha` date NOT NULL,
  PRIMARY KEY (`id_lote`),
  KEY `idx_lote_codigo_catastral` (`codigo_catastral`),
  KEY `idx_lote_producto` (`id_producto`),
  CONSTRAINT `fk_lote_parcela` FOREIGN KEY (`codigo_catastral`) REFERENCES `parcela` (`codigo_catastral`),
  CONSTRAINT `fk_lote_producto` FOREIGN KEY (`id_producto`) REFERENCES `producto` (`id_producto`),
  CONSTRAINT `chk_lote_rendimiento` CHECK ((`rendimiento_estimado` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lote_agricola`
--

LOCK TABLES `lote_agricola` WRITE;
/*!40000 ALTER TABLE `lote_agricola` DISABLE KEYS */;
INSERT INTO `lote_agricola` VALUES (1,'PARC-001',1,'Mango','2021-03-15',5,140.50,'HABILITADO_PARA_COSECHA','2026-12-15'),(2,'PARC-002',3,'Palta','2020-06-10',6,185.00,'HABILITADO_PARA_COSECHA','2026-11-20'),(3,'PARC-003',4,'Arándano','2023-08-20',3,75.20,'HABILITADO_PARA_COSECHA','2026-11-10'),(4,'PARC-004',1,'Mango','2019-04-12',7,260.00,'HABILITADO_PARA_COSECHA','2026-12-20'),(5,'PARC-005',5,'Uva','2022-01-18',4,210.80,'HABILITADO_PARA_COSECHA','2027-01-05');
/*!40000 ALTER TABLE `lote_agricola` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pallet`
--

DROP TABLE IF EXISTS `pallet`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pallet` (
  `id_pallet` int unsigned NOT NULL AUTO_INCREMENT,
  `id_contenedor` int unsigned DEFAULT NULL,
  `fecha_paletizado` date NOT NULL,
  `codigo_trazabilidad` varchar(50) NOT NULL,
  PRIMARY KEY (`id_pallet`),
  UNIQUE KEY `codigo_trazabilidad` (`codigo_trazabilidad`),
  KEY `idx_pallet_contenedor` (`id_contenedor`),
  KEY `idx_pallet_trazabilidad` (`codigo_trazabilidad`),
  CONSTRAINT `fk_pallet_contenedor` FOREIGN KEY (`id_contenedor`) REFERENCES `contenedor_maritimo` (`id_contenedor`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pallet`
--

LOCK TABLES `pallet` WRITE;
/*!40000 ALTER TABLE `pallet` DISABLE KEYS */;
INSERT INTO `pallet` VALUES (1,1,'2026-11-07','TRZ-PAL-0001'),(2,1,'2026-11-07','TRZ-PAL-0002'),(3,2,'2026-11-08','TRZ-PAL-0003'),(4,3,'2026-11-08','TRZ-PAL-0004');
/*!40000 ALTER TABLE `pallet` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `parcela`
--

DROP TABLE IF EXISTS `parcela`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `parcela` (
  `codigo_catastral` varchar(50) NOT NULL,
  `dni_ruc` varchar(15) DEFAULT NULL,
  `ubigeo` char(6) NOT NULL,
  `sector_agricola` varchar(100) NOT NULL,
  `area_hectareas` decimal(10,2) NOT NULL,
  `coordenadas` text NOT NULL,
  PRIMARY KEY (`codigo_catastral`),
  KEY `fk_parcela_productor` (`dni_ruc`),
  CONSTRAINT `fk_parcela_productor` FOREIGN KEY (`dni_ruc`) REFERENCES `productor` (`dni_ruc`),
  CONSTRAINT `chk_parcela_area` CHECK ((`area_hectareas` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `parcela`
--

LOCK TABLES `parcela` WRITE;
/*!40000 ALTER TABLE `parcela` DISABLE KEYS */;
INSERT INTO `parcela` VALUES ('PARC-001','10765432101','140112','Sector La Joya - Valle Zaña',8.50,'POLYGON((-79.581 -6.921, -79.580 -6.921, -79.580 -6.922, -79.581 -6.922, -79.581 -6.921))'),('PARC-002','10765432102','140112','Sector Nuevo Mocupe',12.00,'POLYGON((-79.582 -6.923, -79.581 -6.923, -79.581 -6.924, -79.582 -6.924, -79.582 -6.923))'),('PARC-003','10765432103','130201','Sector Paiján Norte',6.25,'POLYGON((-79.301 -7.731, -79.300 -7.731, -79.300 -7.732, -79.301 -7.732, -79.301 -7.731))'),('PARC-004','10765432104','140108','Sector Olmos Irrigación',15.80,'POLYGON((-79.741 -5.981, -79.740 -5.981, -79.740 -5.982, -79.741 -5.982, -79.741 -5.981))'),('PARC-005','10765432105','110101','Sector Villacurí',10.40,'POLYGON((-75.781 -13.981, -75.780 -13.981, -75.780 -13.982, -75.781 -13.982, -75.781 -13.981))');
/*!40000 ALTER TABLE `parcela` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `producto`
--

DROP TABLE IF EXISTS `producto`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `producto` (
  `id_producto` int unsigned NOT NULL AUTO_INCREMENT,
  `tipo` varchar(50) NOT NULL,
  `variedad` varchar(50) NOT NULL,
  PRIMARY KEY (`id_producto`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `producto`
--

LOCK TABLES `producto` WRITE;
/*!40000 ALTER TABLE `producto` DISABLE KEYS */;
INSERT INTO `producto` VALUES (1,'Fruta','Mango Kent'),(2,'Fruta','Mango Edward'),(3,'Fruta','Palta Hass'),(4,'Fruta','Arándano Biloxi'),(5,'Fruta','Uva Red Globe');
/*!40000 ALTER TABLE `producto` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `productor`
--

DROP TABLE IF EXISTS `productor`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `productor` (
  `dni_ruc` varchar(15) NOT NULL,
  `nombre` varchar(50) NOT NULL,
  `telefono` char(9) DEFAULT NULL,
  `tipo_asociacion` varchar(50) NOT NULL,
  `cuenta_bancaria` varchar(50) NOT NULL,
  PRIMARY KEY (`dni_ruc`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `productor`
--

LOCK TABLES `productor` WRITE;
/*!40000 ALTER TABLE `productor` DISABLE KEYS */;
INSERT INTO `productor` VALUES ('10765432101','Juan Pérez','987654321','Cooperativa Agraria Norte','0011-0111-0001'),('10765432102','María Gómez','987654322','Asociación Valle Verde','0011-0111-0002'),('10765432103','Carlos Ruiz','987654323','Independiente','0011-0111-0003'),('10765432104','Ana Mendoza','987654324','Cooperativa AgroSur','0011-0111-0004'),('10765432105','Luis Torres','987654325','Asociación Valle Verde','0011-0111-0005');
/*!40000 ALTER TABLE `productor` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ticket_acopio`
--

DROP TABLE IF EXISTS `ticket_acopio`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ticket_acopio` (
  `id_ticket` int unsigned NOT NULL AUTO_INCREMENT,
  `id_descarte` int unsigned DEFAULT NULL,
  `id_lote` int unsigned DEFAULT NULL,
  `fecha_recepcion` date NOT NULL,
  `peso_bruto` decimal(10,2) NOT NULL,
  `tara` decimal(10,2) NOT NULL,
  `tarifa_kg` decimal(5,2) NOT NULL,
  `tipo_mercado` varchar(50) NOT NULL,
  `calibre_promedio` decimal(5,2) DEFAULT NULL,
  `peso_neto_pagable` decimal(10,2) DEFAULT NULL,
  `monto_pago` decimal(10,2) NOT NULL,
  PRIMARY KEY (`id_ticket`),
  KEY `fk_ticket_descarte` (`id_descarte`),
  KEY `idx_ticket_lote` (`id_lote`),
  CONSTRAINT `fk_ticket_descarte` FOREIGN KEY (`id_descarte`) REFERENCES `descarte` (`id_descarte`),
  CONSTRAINT `fk_ticket_lote` FOREIGN KEY (`id_lote`) REFERENCES `lote_agricola` (`id_lote`),
  CONSTRAINT `chk_peso_bruto_tara` CHECK ((`peso_bruto` >= `tara`)),
  CONSTRAINT `ticket_acopio_chk_1` CHECK ((`peso_bruto` >= 0)),
  CONSTRAINT `ticket_acopio_chk_2` CHECK ((`tara` >= 0)),
  CONSTRAINT `ticket_acopio_chk_3` CHECK ((`tarifa_kg` > 0)),
  CONSTRAINT `ticket_acopio_chk_4` CHECK ((`calibre_promedio` >= 0)),
  CONSTRAINT `ticket_acopio_chk_5` CHECK ((`peso_neto_pagable` >= 0)),
  CONSTRAINT `ticket_acopio_chk_6` CHECK ((`monto_pago` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ticket_acopio`
--

LOCK TABLES `ticket_acopio` WRITE;
/*!40000 ALTER TABLE `ticket_acopio` DISABLE KEYS */;
INSERT INTO `ticket_acopio` VALUES (1,1,1,'2026-10-28',5200.00,200.00,2.50,'Exportación',52.00,4879.50,12198.75),(2,2,2,'2026-10-30',3100.00,100.00,6.80,'Exportación',48.50,2905.00,19754.00),(3,3,3,'2026-11-02',1560.00,60.00,14.00,'Exportación',16.00,1440.00,20160.00),(4,4,4,'2026-11-04',6000.00,250.00,2.60,'Exportación',55.00,5570.00,14482.00),(5,5,5,'2026-11-06',4000.00,150.00,4.20,'Exportación',22.00,3774.75,15853.95);
/*!40000 ALTER TABLE `ticket_acopio` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tratamiento_fitosanitario`
--

DROP TABLE IF EXISTS `tratamiento_fitosanitario`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tratamiento_fitosanitario` (
  `id_tratamiento` int unsigned NOT NULL AUTO_INCREMENT,
  `id_lote` int unsigned DEFAULT NULL,
  `fecha_aplicacion_plaguicida` date NOT NULL,
  `producto_quimico` varchar(100) NOT NULL,
  `periodo_carencia` int unsigned NOT NULL,
  `fecha_liberacion_cosecha` date NOT NULL,
  PRIMARY KEY (`id_tratamiento`),
  KEY `idx_tratamiento_lote` (`id_lote`),
  CONSTRAINT `fk_tratamiento_lote` FOREIGN KEY (`id_lote`) REFERENCES `lote_agricola` (`id_lote`),
  CONSTRAINT `chk_fecha_liberacion_cosecha` CHECK ((`fecha_liberacion_cosecha` >= `fecha_aplicacion_plaguicida`))
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tratamiento_fitosanitario`
--

LOCK TABLES `tratamiento_fitosanitario` WRITE;
/*!40000 ALTER TABLE `tratamiento_fitosanitario` DISABLE KEYS */;
INSERT INTO `tratamiento_fitosanitario` VALUES (1,1,'2026-10-10','Azufre mojable',10,'2026-10-20'),(2,3,'2026-10-25','Spinosad',14,'2026-11-08'),(3,2,'2026-11-05','Azoxistrobina',7,'2026-11-12'),(4,4,'2026-11-01','Clorpirifos',15,'2026-11-16');
/*!40000 ALTER TABLE `tratamiento_fitosanitario` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary view structure for view `vista_alerta_fitosanitaria`
--

DROP TABLE IF EXISTS `vista_alerta_fitosanitaria`;
/*!50001 DROP VIEW IF EXISTS `vista_alerta_fitosanitaria`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vista_alerta_fitosanitaria` AS SELECT 
 1 AS `id_lote`,
 1 AS `codigo_catastral`,
 1 AS `producto`,
 1 AS `producto_quimico`,
 1 AS `fecha_aplicacion_plaguicida`,
 1 AS `periodo_carencia`,
 1 AS `fecha_liberacion_cosecha`,
 1 AS `estado_liberacion`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vista_productor_parcela`
--

DROP TABLE IF EXISTS `vista_productor_parcela`;
/*!50001 DROP VIEW IF EXISTS `vista_productor_parcela`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vista_productor_parcela` AS SELECT 
 1 AS `dni_ruc`,
 1 AS `nombre_productor`,
 1 AS `tipo_asociacion`,
 1 AS `parcela_asignada`,
 1 AS `ubigeo`,
 1 AS `sector_agricola`,
 1 AS `area_hectareas`,
 1 AS `coordenadas`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vista_trazabilidad_exportacion`
--

DROP TABLE IF EXISTS `vista_trazabilidad_exportacion`;
/*!50001 DROP VIEW IF EXISTS `vista_trazabilidad_exportacion`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vista_trazabilidad_exportacion` AS SELECT 
 1 AS `id_embarque`,
 1 AS `destino_pais`,
 1 AS `id_contenedor`,
 1 AS `puerto_salida`,
 1 AS `puerto_destino`,
 1 AS `codigo_pallet`,
 1 AS `productor`,
 1 AS `codigo_catastral`,
 1 AS `sector_agricola`,
 1 AS `producto`*/;
SET character_set_client = @saved_cs_client;

--
-- Dumping events for database 'agroexportadora'
--

--
-- Dumping routines for database 'agroexportadora'
--

--
-- Final view structure for view `vista_alerta_fitosanitaria`
--

/*!50001 DROP VIEW IF EXISTS `vista_alerta_fitosanitaria`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `vista_alerta_fitosanitaria` AS select `l`.`id_lote` AS `id_lote`,`l`.`codigo_catastral` AS `codigo_catastral`,`pr`.`variedad` AS `producto`,`t`.`producto_quimico` AS `producto_quimico`,`t`.`fecha_aplicacion_plaguicida` AS `fecha_aplicacion_plaguicida`,`t`.`periodo_carencia` AS `periodo_carencia`,`t`.`fecha_liberacion_cosecha` AS `fecha_liberacion_cosecha`,(case when (curdate() >= `t`.`fecha_liberacion_cosecha`) then 'Apto para cosecha' else 'En Periodo de Carencia (Restringido)' end) AS `estado_liberacion` from ((`lote_agricola` `l` join `producto` `pr` on((`l`.`id_producto` = `pr`.`id_producto`))) join `tratamiento_fitosanitario` `t` on((`l`.`id_lote` = `t`.`id_lote`))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vista_productor_parcela`
--

/*!50001 DROP VIEW IF EXISTS `vista_productor_parcela`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `vista_productor_parcela` AS select `pr`.`dni_ruc` AS `dni_ruc`,`pr`.`nombre` AS `nombre_productor`,`pr`.`tipo_asociacion` AS `tipo_asociacion`,`pa`.`codigo_catastral` AS `parcela_asignada`,`pa`.`ubigeo` AS `ubigeo`,`pa`.`sector_agricola` AS `sector_agricola`,`pa`.`area_hectareas` AS `area_hectareas`,`pa`.`coordenadas` AS `coordenadas` from (`productor` `pr` join `parcela` `pa` on((`pr`.`dni_ruc` = `pa`.`dni_ruc`))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vista_trazabilidad_exportacion`
--

/*!50001 DROP VIEW IF EXISTS `vista_trazabilidad_exportacion`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `vista_trazabilidad_exportacion` AS select `emb`.`id_embarque` AS `id_embarque`,`emb`.`destino_pais` AS `destino_pais`,`c`.`id_contenedor` AS `id_contenedor`,`c`.`puerto_salida` AS `puerto_salida`,`c`.`puerto_destino` AS `puerto_destino`,`pal`.`codigo_trazabilidad` AS `codigo_pallet`,`prod`.`nombre` AS `productor`,`par`.`codigo_catastral` AS `codigo_catastral`,`par`.`sector_agricola` AS `sector_agricola`,`pr`.`variedad` AS `producto` from ((((((((`embarque` `emb` join `contenedor_maritimo` `c` on((`emb`.`id_embarque` = `c`.`id_embarque`))) join `pallet` `pal` on((`c`.`id_contenedor` = `pal`.`id_contenedor`))) join `caja` `cj` on((`pal`.`id_pallet` = `cj`.`id_pallet`))) join `ticket_acopio` `ta` on((`cj`.`id_ticket` = `ta`.`id_ticket`))) join `lote_agricola` `l` on((`ta`.`id_lote` = `l`.`id_lote`))) join `producto` `pr` on((`l`.`id_producto` = `pr`.`id_producto`))) join `parcela` `par` on((`l`.`codigo_catastral` = `par`.`codigo_catastral`))) join `productor` `prod` on((`par`.`dni_ruc` = `prod`.`dni_ruc`))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-01 23:33:44
