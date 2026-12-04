<?php
/* ============================================
   NAPLANUJ PLES — instalace databáze (jen z příkazové řádky)
   php api/install.php [--root-user=root] [--root-pass=]
   Vytvoří databázi naplanuj_ples, vlastního DB uživatele,
   tabulky a ukázkové dodavatele. Spustit lze opakovaně.
   ============================================ */
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

$opts = getopt('', ['root-user::', 'root-pass::']);
$rootUser = $opts['root-user'] ?? 'root';
$rootPass = $opts['root-pass'] ?? '';
$dbName = 'naplanuj_ples';
$dbUser = 'naplanuj_ples';
$configFile = __DIR__ . '/config.local.php';

$root = new PDO('mysql:host=127.0.0.1;charset=utf8mb4', $rootUser, $rootPass, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);

// Heslo DB uživatele: použít existující z config.local.php, jinak vygenerovat
if (is_file($configFile)) {
    $cfg = require $configFile;
    $dbPass = $cfg['pass'];
} else {
    $dbPass = bin2hex(random_bytes(16));
}

$root->exec("CREATE DATABASE IF NOT EXISTS `$dbName` CHARACTER SET utf8mb4 COLLATE utf8mb4_czech_ci");
foreach (['localhost', '127.0.0.1'] as $host) {
    $root->exec("CREATE USER IF NOT EXISTS '$dbUser'@'$host' IDENTIFIED BY " . $root->quote($dbPass));
    $root->exec("ALTER USER '$dbUser'@'$host' IDENTIFIED BY " . $root->quote($dbPass));
    $root->exec("GRANT SELECT, INSERT, UPDATE, DELETE ON `$dbName`.* TO '$dbUser'@'$host'");
}

file_put_contents($configFile, "<?php\n// Vygenerováno api/install.php — necommitovat (je v .gitignore)\nreturn " . var_export([
    'host' => '127.0.0.1', 'name' => $dbName, 'user' => $dbUser, 'pass' => $dbPass,
], true) . ";\n");
chmod($configFile, 0644); // čte ho Apache (uživatel daemon); z webu je blokovaný přes .htaccess

$root->exec("USE `$dbName`");
$root->exec(<<<SQL
CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role ENUM('student','supplier') NOT NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS classes (
  user_id INT UNSIGNED PRIMARY KEY,
  school VARCHAR(160) NOT NULL DEFAULT '',
  class_name VARCHAR(40) NOT NULL DEFAULT '',
  ball_date DATE NULL,
  venue VARCHAR(160) NOT NULL DEFAULT '',
  guests INT UNSIGNED NULL,
  budget INT UNSIGNED NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS suppliers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NULL UNIQUE,
  slug VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  type VARCHAR(80) NOT NULL,
  category VARCHAR(20) NOT NULL,
  city VARCHAR(80) NOT NULL DEFAULT '',
  photo VARCHAR(40) NOT NULL DEFAULT 'hero',
  verified TINYINT(1) NOT NULL DEFAULT 0,
  price VARCHAR(60) NOT NULL DEFAULT '',
  unit VARCHAR(40) NOT NULL DEFAULT '',
  rating DECIMAL(2,1) NULL,
  reviews INT UNSIGNED NOT NULL DEFAULT 0,
  about TEXT NULL,
  packages JSON NULL,
  testimonials JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS favorites (
  user_id INT UNSIGNED NOT NULL,
  supplier_id INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, supplier_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS checklist (
  user_id INT UNSIGNED NOT NULL,
  item VARCHAR(20) NOT NULL,
  PRIMARY KEY (user_id, item),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS conversations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id INT UNSIGNED NOT NULL,
  supplier_id INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_pair (student_id, supplier_id),
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS messages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  conversation_id INT UNSIGNED NOT NULL,
  sender_id INT UNSIGNED NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  read_at TIMESTAMP NULL,
  KEY idx_conv (conversation_id, id),
  FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
SQL);

// Ukázkoví dodavatelé (bez účtu — nelze se za ně přihlásit)
$seed = json_decode(file_get_contents(__DIR__ . '/seed-suppliers.json'), true);
$ins = $root->prepare(<<<SQL
INSERT INTO suppliers (slug, name, type, category, city, photo, verified, price, unit, rating, reviews, about, packages, testimonials)
VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
ON DUPLICATE KEY UPDATE slug = slug
SQL);
foreach ($seed as $s) {
    $ins->execute([
        $s['slug'], $s['name'], $s['type'], $s['category'], $s['city'], $s['photo'], (int) $s['verified'],
        $s['price'], $s['unit'], $s['rating'], $s['reviews'], $s['about'],
        json_encode($s['packages'], JSON_UNESCAPED_UNICODE), json_encode($s['testimonials'], JSON_UNESCAPED_UNICODE),
    ]);
}

echo "Hotovo: databáze `$dbName`, uživatel `$dbUser`, " . count($seed) . " ukázkových dodavatelů.\n";
echo "Přihlašovací údaje k DB jsou v api/config.local.php (necommitovat).\n";
