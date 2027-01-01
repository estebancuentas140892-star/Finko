const {vent,acos,sueltas}=require('./v.cjs');const n='Mariadelosangeles';sueltas(['dia','noche'].flatMap(t=>[['n-'+t,vent({w:320,h:568,t,op:'1',n})],['na-'+t,acos({w:568,h:320,t,n})]]))
