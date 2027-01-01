# Recontar Gestão

## Publicar no site a cada alteração

A dona do projeto pediu que toda versão nova do aplicativo seja publicada direto no site dela, na Hostinger, além do .zip e das imagens.

- Site: `recontarcontabilidade.com.br`, pasta `wp-content/plugins/recontar-gestao`.
- Testar antes, subir a versão em `recontar-gestao.php` e compilar com `release.sh`.
- Conferir que o site está na versão anterior, sem alterações feitas por fora, e que há backup recente (`hosting_backups_list-snapshots`).
- Enviar só os arquivos que mudaram, com `hosting_files_start-upload` (`overwrite: true`), deixando `recontar-gestao.php` por último.
- Nunca deixar o .zip no site nem em lugar público: ele leva dados de clientes.
- Limpar o cache (`hosting_cache_clear` e `wordpress_litespeed-cache_purge-lite-speed`) e conferir a versão instalada, `/gestao/` e `/cliente/`.
