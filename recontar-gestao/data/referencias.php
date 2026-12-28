<?php
// Dados iniciais do Recontar Gestão (não acessível pela web).
if ( ! defined( 'ABSPATH' ) ) { exit; }
return json_decode( <<<'RCGJSON'
[]
RCGJSON
, true );
