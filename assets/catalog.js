// [name,brand,viscosity,API,ACEA,OEM,source]. Checked 2026-12-25
const X='. التوافر في مصر لم يتأكد',EGS='. صفحة مصرية رسمية',O='MB 229.3, VW 502.00/505.00, Renault RN0700/RN0710';
const CATALOG=[
['Shell Helix HX5 15W-50','Shell','15W-50','SL/CF','A2/B2','','shell.eg'+EGS],
['Shell Helix HX7 10W-40','Shell','10W-40','SN/CF','A3/B3, A3/B4',O,'shell.com (الصفحة العالمية)'+X],
['Shell Helix HX7 5W-40','Shell','5W-40','SN/CF','A3/B3, A3/B4',O,'shell.com (الصفحة العالمية)'+X],
['Shell Helix HX8 5W-40','Shell','5W-40','SN PLUS','A3/B4',O,'shell.com.my (مواصفة ماليزيا، وقد تختلف). معروض في shop.shell.eg'],
['Mobil Super 3000 X1 5W-40','Mobil','5W-40','SL, SM, SN, SQ, CF','A3/B4','','mobil.com (البرتغال)'+X],
['Mobil Super 1000 X1 20W-50','Mobil','20W-50','SJ, SL, SM, SN, SN PLUS, CF','A3/B3','MB 229.1','mobil.com (صربيا)'+X],
['TotalEnergies Quartz 7000 10W-40','TotalEnergies','10W-40','SN, CF','A3/B4','','lubricants.catalog.totalenergies.com (السنغال)'+X],
['TotalEnergies Quartz 9000 5W-40','TotalEnergies','5W-40','SN/CF','A3/B4','','totalenergies.com.gh (غانا)'+X],
['Castrol EDGE 5W-30 A5/B5','Castrol','5W-30','SN, GF-4','A1/B1, A5/B5','STJLR.03.5003, Ford WSS-M2C913-C','castrol.com/en_eg'+EGS],
['Castrol EDGE 5W-40 A3/B4','Castrol','5W-40','SN/CF','A3/B3, A3/B4','MB 229.3/229.5/226.5, VW 502.00/505.00, BMW LL-01, Porsche A40, RN0700/RN0710','castrol.com/en_eg'+EGS],
['Castrol EDGE 10W-60','Castrol','10W-60','SN','A3/B4','','castrol.com/en_eg'+EGS]
].map(a=>[a[0],a[1],'زيت محرك','','',a[6],a[2],a[3],a[4],a[5],'','','']);
const LM='liqui-moly.com (كتالوج عالمي). التوافر في مصر لم يتأكد',W='. استخدمه فقط إذا سمحت الشركة المصنعة، واتبع تعليمات العبوة';
// [name,brand,type,features,use,source]
[['Liqui Moly Engine Flush','Liqui Moly','إضافة محرك','يزيل الرواسب من دورة الزيت','يضاف للزيت القديم والمحرك ساخن، ثم يدور المحرك على السلانسيه حسب العبوة ويغير الزيت والفلتر',LM],
['Liqui Moly Cera Tec','Liqui Moly','إضافة محرك','حماية سيراميكية من الاحتكاك والتآكل','يضاف لزيت المحرك. لا يستخدم مع الدبرياج المبتل',LM],
['Liqui Moly MoS2 Anti-Friction','Liqui Moly','إضافة محرك','تقليل الاحتكاك والتآكل بمادة MoS2','يضاف لزيت المحرك',LM],
['Liqui Moly Injection Cleaner','Liqui Moly','إضافة وقود','ينظف رواسب الرشاشات ودورة البنزين','يضاف لخزان البنزين',LM],
['Liqui Moly Speed Tec Gasoline','Liqui Moly','إضافة وقود','إضافة بنزين لتحسين نعومة التسارع','يضاف لخزان البنزين',LM],
['RZoil RZ59E Ceramic Engine Protection','RZoil','إضافة محرك','جزيئات سيراميك لتقليل الاحتكاك والتآكل، 300 مل','تكفي 5 لتر زيت وتضاف للزيت والمحرك ساخن','amazon.eg (وصف البائع)'],
['RZoil RZ21G 5 in 1 Fuel Additive','RZoil','إضافة وقود','ينظف رواسب الرشاشات وصمامات السحب، 300 مل. مخصص لمحركات الحقن المباشر للبنزين','يضاف لخزان البنزين فقط','sabrystores.com (وصف البائع)'],
['RZoil RZ20G Petrol System Cleaner','RZoil','إضافة وقود','منظف دورة البنزين والرشاشات، 300 مل','يضاف لخزان البنزين','amazon.eg (وصف البائع)']
].forEach(a=>CATALOG.push([a[0],a[1],a[2],a[3],a[4]+W,a[5],'','','','','','','']));
