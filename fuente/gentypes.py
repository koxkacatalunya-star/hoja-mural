import json
S={
'bandeja':['limpieza de bandeja','limpieza de bandejas','limpieza bandeja','bandeja','bandejas'],
'evap':['limpieza de evaporador','limpieza del evaporador','limpieza evaporador','evaporador','evaporadores'],
'vent':['ventiladores','ventilador','revisar ventiladores'],
'ilum':['iluminacion','luz','luces'],
'coloc':['colocacion de genero','colocacion del genero','colocacion genero','colocacion','genero'],
'ruidos':['ruidos y vibraciones','ruidos','ruido','vibraciones','vibracion'],
'fugas':['repaso de fugas','repaso fugas','fugas','fuga'],
'mueble':['estado general del mueble','estado general mueble','estado general','estado del mueble','mueble'],
'evapgen':['estado general evaporador','estado general del evaporador','estado del evaporador','estado evaporador'],
'paneles':['estado paneles y puerta','estado de paneles','estado paneles','paneles','puerta','puertas'],
}
P=[{'l':'Set','u':'ºC','f':'num','s':['set point','setpoint','set','consigna','punto de consigna','temperatura de consigna']},
   {'l':'Intervalos descarches','u':'horas','f':'num','s':['intervalo de descarches','intervalo de descarche','intervalos de descarches','intervalos de descarche','intervalos descarches','intervalos','intervalo']},
   {'l':'Tª final descarche','u':'ºC','f':'num','s':['temperatura final de descarche','temperatura final','final de descarche','fin de descarche','final descarche','final']},
   {'l':'Tiempo máximo descarche','u':'min','f':'num','s':['tiempo maximo de descarche','tiempo maximo','duracion maxima','duracion de descarche','duracion','tiempo']}]
R=lambda l,k: {'l':l,'s':S[k]}
mueble_rows=[R('Limpieza bandeja','bandeja'),R('Limpieza evaporador','evap'),R('Ventiladores','vent'),R('Iluminación','ilum'),R('Colocación género','coloc'),R('Ruidos y vibraciones','ruidos'),R('Repaso fugas','fugas'),R('Estado general mueble','mueble')]
camara_rows=[R('Limpieza bandeja','bandeja'),R('Limpieza evaporador','evap'),R('Ventiladores','vent'),R('Iluminación','ilum'),R('Estado general evaporador','evapgen'),R('Ruidos y vibraciones','ruidos'),R('Repaso fugas','fugas'),R('Estado paneles/puerta','paneles')]
auto_rows=[R('Limpieza bandeja','bandeja'),R('Limpieza evaporador','evap'),R('Ventiladores','vent'),R('Iluminación','ilum'),R('Estado general evaporador','evapgen'),R('Ruidos y vibraciones','ruidos'),R('Repaso fugas','fugas'),R('Estado general mueble','mueble')]
asp={'l':'Tª Aspiración','k':'val','u':'ºC','s':['temperatura de aspiracion','temperatura aspiracion','aspiracion']}
txt=lambda l,s: {'l':l,'f':'txt','s':s}
T=[
 {'id':'mural','t':'Mural','file':'04 MTO.HOJA MURAL','src':'04_MTO.HOJA_MURAL','pre':['mural','murales'],'rows':mueble_rows,'fields':P},
 {'id':'semimural','t':'Semimural','file':'05 MTO.HOJA SEMIMURAL','src':'05_MTO.HOJA_SEMIMURAL','pre':['semimural','semimurales','semi mural'],'rows':mueble_rows,'fields':P},
 {'id':'camara','t':'Cámara','file':'06 MTO.HOJA CAMARA','src':'06_MTO.HOJA_CAMARA','pre':['camara','camaras'],'rows':camara_rows,'fields':P},
 {'id':'obrador','t':'Obrador','file':'07 MTO.HOJA OBRADOR','src':'07_MTO.HOJA_OBRADOR','pre':['obrador','obradores'],'rows':camara_rows,'fields':P},
 {'id':'climaext','t':'Clima exterior','file':'08 MTO.CLIMA EXTERIOR','src':'08_MTO.CLIMA_EXTERIOR','pre':['clima exterior','exterior','unidad exterior','clima'],
  'rows':[{'l':'Limpieza condensador','s':['limpieza de condensador','limpieza del condensador','limpieza condensador','limpieza']},
          {'l':'Estado condensador','s':['estado del condensador','estado condensador','condensador']},
          R('Revisar ventiladores','vent'),
          {'l':'Revisar aislamiento','s':['revisar aislamiento','aislamiento','aislamientos']},
          asp,
          {'l':'Tª Descarga','k':'val','u':'ºC','s':['temperatura de descarga','temperatura descarga','descarga']},
          {'l':'Estado silentblocks/soportes','s':['estado silentblocks','estado de silentblocks','silentblocks','silentblock','silent blocks','silenblocks','silent','soportes']},
          R('Ruidos y vibraciones','ruidos')],
  'fields':[txt('Estado conductos y rejas',['estado conductos y rejas','estado de conductos','conductos y rejas','conductos','rejas']),
            txt('Cambio correa (si procede)',['cambio de correa','cambio correa']),
            {'l':'Consumo','f':'num3','u':'A','s':['consumo','consumos','amperios']},
            txt('Modelo correa (si hay)',['modelo de correa','modelo correa'])]},
 {'id':'climaint','t':'Clima interior','file':'09 MTO.CLIMA INTERIOR','src':'09_MTO.CLIMA_INTERIOR','pre':['clima interior','interior','unidad interior','clima'],
  'rows':[{'l':'Limpieza o cambio filtro','s':['limpieza o cambio de filtro','limpieza o cambio filtro','cambio de filtro','cambio filtro','limpieza de filtro','limpieza filtro','filtros','filtro']},
          {'l':'Revisar estado evaporador','s':['revisar estado evaporador','estado del evaporador','estado evaporador','evaporador']},
          R('Revisar ventiladores','vent'),
          {'l':'Limpieza carátula','s':['limpieza de caratula','limpieza caratula','caratula','caratulas']},
          asp,
          {'l':'Tª Impulsión','k':'val','u':'ºC','s':['temperatura de impulsion','temperatura impulsion','impulsion']},
          {'l':'Limpieza bandeja y desagüe','s':['limpieza bandeja y desague','limpieza de bandeja','limpieza bandeja','bandeja','desague']},
          R('Ruidos y vibraciones','ruidos')],
  'fields':[txt('Estado conductos y rejas',['estado conductos y rejas','estado de conductos','conductos y rejas','conductos','rejas']),
            txt('Pulverizar antibacterias',['pulverizar antibacterias','antibacterias','antibacteriano','pulverizar']),
            txt('Modelo correa y cambio',['modelo correa y cambio','modelo de correa','modelo correa','cambio correa','correa']),
            {'l':'Revisar SET y modo','f':'setmod','s':['revisar set y modo','set y modo','revisar set','set','consigna']}]},
 {'id':'hielo','t':'Máquina de hielo','file':'12 MTO.HOJA MAQUINA DE HIELO','src':'12_MTO.HOJA_MAQUINA_DE_HIELO','pre':['maquina de hielo','maquina hielo','hielo','maquina'],
  'rows':[{'l':'Limpieza condensador','s':['limpieza de condensador','limpieza condensador','condensador']},
          {'l':'Ventilador y eje','s':['ventilador y eje','ventilador','ventiladores','eje']},
          {'l':'Engrase micro llenado','s':['engrase micro llenado','engrase del micro','engrase','micro llenado','micro']},
          {'l':'Filtro agua (si hay)','s':['filtro de agua','filtro agua','filtro']},
          {'l':'Estado general máquina','s':['estado general de la maquina','estado general maquina','estado de la maquina','estado general']},
          R('Ruidos y vibraciones','ruidos'),R('Repaso fugas','fugas'),
          {'l':'Estado general silo','s':['estado general del silo','estado general silo','estado del silo','silo']}],
  'fields':[{'l':'Regulación disyuntor','f':'num','u':'A','s':['regulacion del disyuntor','regulacion disyuntor','disyuntor']},
            {'l':'Consumo reductora','f':'num','u':'A','s':['consumo de la reductora','consumo reductora','reductora']},
            {'l':'Consumo máquina general','f':'num','u':'A','s':['consumo maquina general','consumo de la maquina','consumo general','consumo maquina','consumo']},
            txt('Revisión cal',['revision de cal','revision cal','cal'])]},
 {'id':'autonomas','t':'Autónomas','file':'13 MTO.HOJA AUTONOMAS','src':'13_MTO.HOJA_AUTONOMAS','pre':['autonomas','autonoma','autonomo','autonomos'],'rows':auto_rows,'fields':P},
]
# ---- grid types ----
def comp_cols(): return [
 {'c':1,'id':'marca','l':'Marca','cfg':1,'s':['marca']},{'c':2,'id':'modelo','l':'Modelo','cfg':1,'s':['modelo']},
 {'c':3,'id':'r','l':'R','u':'A','grp':'consumo'},{'c':4,'id':'s','l':'S','u':'A','grp':'consumo'},{'c':5,'id':'t','l':'T','u':'A','grp':'consumo'}]
central={'id':'central','t':'Central','file':'10 MTO.CENTRAL','src':'10_MTO.CENTRAL_POSITIVA_1','kind':'grid','pre':['central','centrales'],
 'head':[{'k':'H0','l':'Central','name':1},{'k':'H1','l':'Fecha','date':1},{'k':'H2','l':'Marca','cfg':1},{'k':'H3','l':'Modelo','cfg':1},{'k':'H4','l':'Nº serie','cfg':1},{'k':'H5','l':'Gas','cfg':1,'s':['gas','refrigerante']},{'k':'H6','l':'Kg','cfg':1,'u':'kg','s':['kilos','kilogramos','kg','carga']}],
 'hp':[[[2,'H0'],[6,'H1',' ']],[[3,'H2'],[7,'H3','+']],[[1,'H4',' ']],[[4,'H5'],[11,'H6','+']]],
 'rows':[{'l':'Compresor %d'%(i+1),'s':['compresor %d'%(i+1)],'r':2+i,'cols':comp_cols()+[
     {'c':6,'id':'aceite','l':'Nivel aceite','s':['nivel de aceite','nivel aceite','aceite']},
     {'c':7,'id':'preso','l':'Presostatos','s':['regulacion de presostatos','regulacion presostatos','presostatos','presostato']},
     {'c':8,'id':'silent','l':'Silent blocks','s':['estado silent blocks','silent blocks','silentblocks','silenblocks','silent']},
     {'c':9,'id':'vib','l':'Vibraciones y ruidos','s':['vibraciones y ruidos','vibraciones','ruidos','ruido']}]} for i in range(3)]+
  [{'l':l,'s':s,'r':r,'cols':[{'c':1,'id':'v','l':'','u':u}]} for (l,s,r,u) in [
   ('Nivel líquido',['nivel de liquido','nivel liquido','liquido'],8,''),
   ('Nivel aceite',['nivel de aceite','nivel aceite','aceite'],9,''),
   ('Presión evaporación',['presion de evaporacion','presion evaporacion','presion de baja','baja'],10,'Bar'),
   ('Presión condensación',['presion de condensacion','presion condensacion','presion de alta','alta'],11,'Bar'),
   ('Consigna evaporación',['consigna de evaporacion','consigna evaporacion'],12,'ºC'),
   ('Consigna descarga',['consigna de descarga','consigna descarga'],13,'ºC'),
   ('Ruidos y vibraciones',['ruidos y vibraciones','ruidos','vibraciones'],14,''),
   ('Test acidez aceite',['test de acidez','test acidez','acidez'],15,''),
   ('Repaso fugas',['repaso de fugas','repaso fugas','fugas','fuga'],16,'')]],
 'extra':[]}
def turb(i):
    r=3+i
    if i<3: cols=comp_cols()+[{'c':6,'id':'engrase','l':'Engrase eje','s':['engrase de eje','engrase del eje','engrase eje','engrase']},{'c':7,'id':'silent','l':'Silent blocks','s':['estado silent blocks','silent blocks','silentblocks','silenblocks','silent']},{'c':8,'id':'vib','l':'Vibraciones y ruidos','s':['vibraciones y ruidos','vibraciones','ruidos']},{'c':9,'id':'correas','l':'Estado correas','s':['estado de correas','estado correas','correas','correa']},{'c':11,'id':'si','l':'Cambio correas SI','x':1},{'c':13,'id':'no','l':'Cambio correas NO','x':1}]
    else: cols=[{'c':1,'id':'marca','l':'Marca','cfg':1,'s':['marca']},{'c':2,'id':'modelo','l':'Modelo','cfg':1,'s':['modelo']},{'c':3,'id':'rst','l':'Consumo','u':'A','grp':'consumo'},{'c':4,'id':'engrase','l':'Engrase eje','s':['engrase de eje','engrase del eje','engrase eje','engrase']},{'c':5,'id':'silent','l':'Silent blocks','s':['estado silent blocks','silent blocks','silentblocks','silenblocks','silent']},{'c':6,'id':'vib','l':'Vibraciones y ruidos','s':['vibraciones y ruidos','vibraciones','ruidos']},{'c':7,'id':'correas','l':'Estado correas','s':['estado de correas','estado correas','correas','correa']},{'c':9,'id':'si','l':'Cambio correas SI','x':1},{'c':11,'id':'no','l':'Cambio correas NO','x':1}]
    return {'l':'Turbina %d'%(i+1),'s':['turbina %d'%(i+1),'ventilador %d'%(i+1)],'r':r,'cols':cols}
cond={'id':'condensador','t':'Condensador','file':'11 MTO.CONDENSADOR','src':'11_MTO.CONDENSADOR','kind':'grid','pre':['condensador','condensadores'],
 'head':[{'k':'H0','l':'Condensador','name':1},{'k':'H1','l':'Fecha','date':1},{'k':'H2','l':'Marca','cfg':1},{'k':'H3','l':'Modelo','cfg':1},{'k':'H4','l':'Nº serie','cfg':1},{'k':'G1_10','l':'Modelo correas','cfg':1,'s':['modelo de correas','modelo correas','modelo de correa','modelo correa']}],
 'hp':[[[0,'H0','+'],[5,'H1',' ']],[[1,'H2'],[5,'H3']],[[2,'H4']]],
 'rows':[turb(i) for i in range(4)]+
  [{'l':'Limpieza condensador','s':['limpieza del condensador','limpieza de condensador','limpieza condensador','limpieza'],'r':9,'cols':[{'c':1,'id':'cepillo','l':'Cepillo','x':1,'s':['cepillo']},{'c':2,'id':'bufadora','l':'Bufadora','x':1,'s':['bufadora','sopladora','soplador']},{'c':3,'id':'aire','l':'Compresor aire','x':1,'s':['compresor de aire','compresor aire','aire comprimido']},{'c':4,'id':'n2','l':'Nitrógeno','x':1,'s':['nitrogeno']}]}]+
  [{'l':l,'s':s,'r':r,'cols':[{'c':1,'id':'v','l':'','u':u}]} for (l,s,r,u) in [
   ('Entrada aire',['entrada de aire','entrada aire','temperatura de entrada','entrada'],10,'ºC'),
   ('Salida aire',['salida de aire','salida aire','temperatura de salida','salida'],11,'ºC'),
   ('Estado silentblocks',['estado silentblocks','estado de silentblocks','silentblocks','silent blocks','silenblocks','silent'],12,''),
   ('Ruidos y vibraciones',['ruidos y vibraciones','ruidos','vibraciones'],13,''),
   ('Estado general',['estado general'],14,''),
   ('Repaso fugas',['repaso de fugas','repaso fugas','fugas','fuga'],15,''),
   ('Estado aletas',['estado de aletas','estado aletas','aletas'],16,''),
   ('Conductos',['conductos','conducto'],17,'')]],
 'obs':[9,5]}
T+= [central,cond]
json.dump(T,open('types.json','w'),ensure_ascii=False,indent=0)
print(len(T))
