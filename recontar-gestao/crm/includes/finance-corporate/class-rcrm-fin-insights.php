<?php
if (!defined('ABSPATH')) exit;
class RCRM_Fin_Insights {
    public static function generate($cid,$start,$end){
        $cur=new RCRM_Fin_Calculator($cid,$start,$end);$s=$cur->snapshot();
        $pstart=date('Y-m-01',strtotime($start.' -1 month'));$pend=date('Y-m-t',strtotime($pstart));$prev=(new RCRM_Fin_Calculator($cid,$pstart,$pend))->snapshot();
        $out=[];
        $gf=self::growth($s['faturamento'],$prev['faturamento']);$gd=self::growth($s['despesas'],$prev['despesas']);
        if($prev['faturamento']>0 && $prev['despesas']>0 && $gd>$gf+5) $out[]=['level'=>'warning','title'=>'Despesas crescendo mais rápido','text'=>sprintf('Suas despesas cresceram %.1f%%, enquanto o faturamento variou %.1f%% em relação ao mês anterior.',$gd,$gf)];
        if($s['breakeven']>0){$delta=$s['faturamento']-$s['breakeven'];$out[]=['level'=>$delta>=0?'good':'danger','title'=>'Ponto de equilíbrio','text'=>$delta>=0?sprintf('O faturamento está R$ %s acima do ponto de equilíbrio.',number_format($delta,2,',','.')):sprintf('Faltam R$ %s para cobrir o ponto de equilíbrio.',number_format(abs($delta),2,',','.'))];}
        if($s['goal_revenue']>0 && $s['faturamento']<$s['goal_revenue']){$missing=$s['goal_revenue']-$s['faturamento'];$sales=$s['ticket']>0?ceil($missing/$s['ticket']):0;$txt=sprintf('Faltam R$ %s para a meta de faturamento.',number_format($missing,2,',','.'));if($sales)$txt.=' Com o ticket atual, isso equivale a cerca de '.$sales.' clientes/vendas.';$out[]=['level'=>'info','title'=>'Meta mensal','text'=>$txt];}
        $target=(float)$s['reserve']['target_months']; if($target>0 && $s['reserve_months']<$target) $out[]=['level'=>'warning','title'=>'Reserva financeira','text'=>sprintf('Sua reserva cobre aproximadamente %.1f mês(es) das despesas fixas. A meta cadastrada é %.1f mês(es).',$s['reserve_months'],$target)];
        if($s['overdue']>0)$out[]=['level'=>'danger','title'=>'Recebimentos vencidos','text'=>sprintf('Há R$ %s em valores vencidos a receber.',number_format($s['overdue'],2,',','.'))];
        $cap=$s['capacity'];if((float)$cap['max_units']>0){$util=(float)$cap['actual_units']/(float)$cap['max_units']*100;if($util<70)$out[]=['level'=>'info','title'=>'Capacidade disponível','text'=>sprintf('Você utilizou %.0f%% da capacidade cadastrada neste mês.',$util)];}
        if($prev['margem']!=0 && $s['margem']<$prev['margem']-3)$out[]=['level'=>'warning','title'=>'Margem em queda','text'=>sprintf('A margem caiu de %.1f%% para %.1f%%. Vale revisar custos e preços.',$prev['margem'],$s['margem'])];
        return array_slice($out,0,4);
    }
    private static function growth($a,$b){return $b!=0?(($a-$b)/abs($b)*100):0;}
}
