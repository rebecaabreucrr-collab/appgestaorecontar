<?php
if (!defined('ABSPATH')) exit;

class RCRM_Fin_DB {
    public static function t($name){ global $wpdb; return $wpdb->prefix . 'rfc_' . $name; }

    public static function activate(){
        self::install_schema();
        self::add_caps();
        self::seed_defaults();
        if (!wp_next_scheduled('rfc_daily_recurring')) wp_schedule_event(time()+300, 'daily', 'rfc_daily_recurring');
        // Mantém a versão do esquema legado enquanto o antigo módulo financeiro ainda estiver ativo.
        // A versão da integração nativa é controlada separadamente por rcrm_fin_integrated_version.
        if (version_compare((string)get_option('rfc_db_version','0'), '1.0.0', '<')) update_option('rfc_db_version', '1.0.0');
    }
    public static function deactivate(){
        $ts = wp_next_scheduled('rfc_daily_recurring'); if ($ts) wp_unschedule_event($ts, 'rfc_daily_recurring');
    }
    public static function maybe_upgrade(){ self::activate(); }
    private static function add_caps(){
        $role = get_role('administrator');
        if ($role) foreach(['rfc_view','rfc_manage','rfc_export','rfc_settings'] as $cap) $role->add_cap($cap);
    }
    private static function install_schema(){
        global $wpdb; require_once ABSPATH . 'wp-admin/includes/upgrade.php'; $cc = $wpdb->get_charset_collate();
        $sql = [];
        $sql[] = "CREATE TABLE ".self::t('companies')." (
            id bigint unsigned NOT NULL AUTO_INCREMENT,
            name varchar(190) NOT NULL, document varchar(32) NULL, active tinyint(1) NOT NULL DEFAULT 1,
            created_at datetime NOT NULL, updated_at datetime NOT NULL,
            PRIMARY KEY(id), KEY active(active)
        ) $cc;";
        $sql[] = "CREATE TABLE ".self::t('accounts')." (
            id bigint unsigned NOT NULL AUTO_INCREMENT, company_id bigint unsigned NOT NULL,
            name varchar(190) NOT NULL, type varchar(30) NOT NULL DEFAULT 'bank', initial_balance decimal(18,2) NOT NULL DEFAULT 0,
            active tinyint(1) NOT NULL DEFAULT 1, created_at datetime NOT NULL, updated_at datetime NOT NULL,
            PRIMARY KEY(id), KEY company_id(company_id)
        ) $cc;";
        $sql[] = "CREATE TABLE ".self::t('categories')." (
            id bigint unsigned NOT NULL AUTO_INCREMENT, company_id bigint unsigned NOT NULL,
            name varchar(190) NOT NULL, entry_type varchar(20) NOT NULL, behavior varchar(20) NOT NULL DEFAULT 'fixed',
            active tinyint(1) NOT NULL DEFAULT 1, created_at datetime NOT NULL,
            PRIMARY KEY(id), KEY company_type(company_id,entry_type)
        ) $cc;";
        $sql[] = "CREATE TABLE ".self::t('services')." (
            id bigint unsigned NOT NULL AUTO_INCREMENT, company_id bigint unsigned NOT NULL,
            name varchar(190) NOT NULL, price decimal(18,2) NOT NULL DEFAULT 0, direct_cost decimal(18,2) NOT NULL DEFAULT 0,
            tax_rate decimal(8,4) NOT NULL DEFAULT 0, hours decimal(10,2) NOT NULL DEFAULT 0, active tinyint(1) NOT NULL DEFAULT 1,
            created_at datetime NOT NULL, updated_at datetime NOT NULL,
            PRIMARY KEY(id), KEY company_id(company_id)
        ) $cc;";
        $sql[] = "CREATE TABLE ".self::t('entries')." (
            id bigint unsigned NOT NULL AUTO_INCREMENT, company_id bigint unsigned NOT NULL,
            entry_type varchar(20) NOT NULL, description varchar(255) NOT NULL, client_id bigint unsigned NULL,
            client_name varchar(190) NULL, supplier_name varchar(190) NULL, service_id bigint unsigned NULL,
            category_id bigint unsigned NULL, account_id bigint unsigned NULL,
            amount decimal(18,2) NOT NULL DEFAULT 0, competence_date date NOT NULL, due_date date NULL,
            status varchar(20) NOT NULL DEFAULT 'open', recurring_rule_id bigint unsigned NULL,
            notes text NULL, source varchar(40) NULL, source_id varchar(100) NULL, created_at datetime NOT NULL, updated_at datetime NOT NULL,
            PRIMARY KEY(id), KEY company_type(company_id,entry_type), KEY source_ref(source,source_id), KEY competence_date(competence_date), KEY due_date(due_date), KEY status(status), KEY client_id(client_id)
        ) $cc;";
        $sql[] = "CREATE TABLE ".self::t('payments')." (
            id bigint unsigned NOT NULL AUTO_INCREMENT, company_id bigint unsigned NOT NULL, entry_id bigint unsigned NOT NULL,
            account_id bigint unsigned NULL, amount decimal(18,2) NOT NULL DEFAULT 0, paid_at date NOT NULL,
            method varchar(50) NULL, notes text NULL, created_at datetime NOT NULL,
            PRIMARY KEY(id), KEY company_entry(company_id,entry_id), KEY paid_at(paid_at)
        ) $cc;";
        $sql[] = "CREATE TABLE ".self::t('recurring_rules')." (
            id bigint unsigned NOT NULL AUTO_INCREMENT, company_id bigint unsigned NOT NULL,
            entry_type varchar(20) NOT NULL, description varchar(255) NOT NULL, client_id bigint unsigned NULL, client_name varchar(190) NULL,
            supplier_name varchar(190) NULL, service_id bigint unsigned NULL, category_id bigint unsigned NULL, account_id bigint unsigned NULL,
            amount decimal(18,2) NOT NULL DEFAULT 0, due_day tinyint unsigned NOT NULL DEFAULT 10,
            start_date date NOT NULL, end_date date NULL, frequency varchar(20) NOT NULL DEFAULT 'monthly', active tinyint(1) NOT NULL DEFAULT 1,
            created_at datetime NOT NULL, updated_at datetime NOT NULL,
            PRIMARY KEY(id), KEY company_active(company_id,active)
        ) $cc;";
        $sql[] = "CREATE TABLE ".self::t('tax_provisions')." (
            id bigint unsigned NOT NULL AUTO_INCREMENT, company_id bigint unsigned NOT NULL,
            competence_date date NOT NULL, name varchar(120) NOT NULL, amount decimal(18,2) NOT NULL DEFAULT 0,
            reserved_amount decimal(18,2) NOT NULL DEFAULT 0, due_date date NULL, paid tinyint(1) NOT NULL DEFAULT 0, created_at datetime NOT NULL,
            PRIMARY KEY(id), KEY company_comp(company_id,competence_date)
        ) $cc;";
        $sql[] = "CREATE TABLE ".self::t('withdrawals')." (
            id bigint unsigned NOT NULL AUTO_INCREMENT, company_id bigint unsigned NOT NULL,
            kind varchar(30) NOT NULL, amount decimal(18,2) NOT NULL DEFAULT 0, occurred_at date NOT NULL,
            description varchar(255) NULL, account_id bigint unsigned NULL, created_at datetime NOT NULL,
            PRIMARY KEY(id), KEY company_date(company_id,occurred_at), KEY kind(kind)
        ) $cc;";
        $sql[] = "CREATE TABLE ".self::t('reserves')." (
            id bigint unsigned NOT NULL AUTO_INCREMENT, company_id bigint unsigned NOT NULL,
            amount decimal(18,2) NOT NULL DEFAULT 0, target_months decimal(6,2) NOT NULL DEFAULT 3,
            reference_date date NOT NULL, notes text NULL, created_at datetime NOT NULL,
            PRIMARY KEY(id), KEY company_date(company_id,reference_date)
        ) $cc;";
        $sql[] = "CREATE TABLE ".self::t('goals')." (
            id bigint unsigned NOT NULL AUTO_INCREMENT, company_id bigint unsigned NOT NULL,
            goal_type varchar(30) NOT NULL, period_start date NOT NULL, period_end date NOT NULL,
            target_value decimal(18,2) NOT NULL DEFAULT 0, created_at datetime NOT NULL, updated_at datetime NOT NULL,
            PRIMARY KEY(id), KEY company_period(company_id,period_start,period_end), KEY goal_type(goal_type)
        ) $cc;";
        $sql[] = "CREATE TABLE ".self::t('capacity')." (
            id bigint unsigned NOT NULL AUTO_INCREMENT, company_id bigint unsigned NOT NULL,
            period_start date NOT NULL, unit_label varchar(40) NOT NULL DEFAULT 'atendimentos', max_units decimal(12,2) NOT NULL DEFAULT 0,
            actual_units decimal(12,2) NOT NULL DEFAULT 0, productive_hours decimal(12,2) NOT NULL DEFAULT 0,
            worked_hours decimal(12,2) NOT NULL DEFAULT 0, created_at datetime NOT NULL, updated_at datetime NOT NULL,
            PRIMARY KEY(id), UNIQUE KEY company_period(company_id,period_start)
        ) $cc;";
        $sql[] = "CREATE TABLE ".self::t('audit')." (
            id bigint unsigned NOT NULL AUTO_INCREMENT, company_id bigint unsigned NULL, user_id bigint unsigned NULL,
            action varchar(80) NOT NULL, entity varchar(80) NOT NULL, entity_id bigint unsigned NULL,
            payload longtext NULL, created_at datetime NOT NULL,
            PRIMARY KEY(id), KEY company_date(company_id,created_at), KEY user_id(user_id)
        ) $cc;";
        foreach($sql as $q) dbDelta($q);
    }
    private static function seed_defaults(){
        global $wpdb; $now=current_time('mysql');
        $companies=self::t('companies');
        $cid=(int)$wpdb->get_var("SELECT id FROM $companies ORDER BY id LIMIT 1");
        if(!$cid){ $wpdb->insert($companies,['name'=>'RECONTAR Contabilidade','created_at'=>$now,'updated_at'=>$now]); $cid=(int)$wpdb->insert_id; }
        if(!get_option('rfc_default_company')) update_option('rfc_default_company',$cid);
        $cats=self::t('categories');
        if(!(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM $cats WHERE company_id=%d",$cid))){
            $defaults=[
              ['Receitas de serviços','revenue','variable'],['Outras receitas','revenue','variable'],
              ['Administrativo','expense','fixed'],['Marketing','expense','fixed'],['Tecnologia','expense','fixed'],
              ['Pessoal','expense','fixed'],['Operacional fixo','expense','fixed'],['Custo variável do serviço','expense','variable'],
              ['Taxas e meios de pagamento','expense','variable'],['Outras despesas','expense','fixed']
            ];
            foreach($defaults as $d) $wpdb->insert($cats,['company_id'=>$cid,'name'=>$d[0],'entry_type'=>$d[1],'behavior'=>$d[2],'active'=>1,'created_at'=>$now]);
        }
    }
    public static function audit($action,$entity,$entity_id=0,$payload=[],$company_id=null){
        global $wpdb; $wpdb->insert(self::t('audit'),[
            'company_id'=>$company_id?:self::company_id(),'user_id'=>get_current_user_id(),'action'=>$action,'entity'=>$entity,
            'entity_id'=>$entity_id?:null,'payload'=>wp_json_encode($payload),'created_at'=>current_time('mysql')
        ]);
    }
    public static function company_id(){ return max(1,(int)get_option('rfc_default_company',1)); }
}
