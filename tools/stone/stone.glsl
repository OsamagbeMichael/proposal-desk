#version 300 es
precision highp float;precision highp int;
out vec4 o;uniform vec2 R;uniform int F;uniform int SCENE;uniform float WET;uniform vec3 BG;uniform vec2 OFF;uniform float WHOLE,DUST,EXP,MASK;uniform vec3 CP,CT;uniform float FOV,APER,FOCUS,ROLL,ORTHO;
uint sd;float rnd(){sd=sd*747796405u+2891336453u;uint w=((sd>>((sd>>28u)+4u))^sd)*277803737u;w=(w>>22u)^w;return float(w)/4294967295.;}
vec3 h3(vec3 p){uvec3 q=uvec3(ivec3(p)+ivec3(32768))*uvec3(1597334673u,3812015801u,2798796415u);uint n=(q.x^q.y^q.z);uvec3 r=n*uvec3(1597334673u,3812015801u,2798796415u);r^=r>>15u;r*=2246822519u;r^=r>>13u;return vec3(r)/4294967295.;}
float h1(vec3 p){return h3(p).x;}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p,int n){float a=.5,s=0.;for(int i=0;i<n;i++){s+=a*ns(p);p=p*2.03+vec3(7.1,3.3,5.7);a*=.5;}return s;}
// x: nearest distance, y: second minus first, z: cell id
vec3 vor(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),h=h3(i+g);float d=length(g+h-f);if(d<a){b=a;a=d;id=h.z*.77+h.x*.23;}else if(d<b)b=d;}return vec3(a,b-a,id);}
int ROWS(){return SCENE==0?1:SCENE==1?7:1;}
const float PITCH=2.16;
// fracture i of row r sits at this x
float br(float i,float r){return (i+(h1(vec3(i,r,3.))-.5)*.72)*4.4;}
float cyl(vec3 p,float r,out float pc){
  float i=floor(p.x/4.4+.5);float best=1e9;pc=0.;
  float near=abs(length(p.yz)-1.);float dsp=0.;
  if(near<.12){dsp=(fb(p*vec3(2.2,3.,3.),3)-.45)*.035+(ns(p*16.)-.5)*.006+sin(p.x*26.+ns(p*1.3)*5.)*.0022;}
  float c=length(p.yz)-1.+dsp;
  if(WHOLE>.5)return c;
  for(float k=-1.;k<=1.;k++){float a=br(i+k,r),b=br(i+k+1.,r);
    float tilt=(h1(vec3(i+k,r,9.))-.5)*.9,tilt2=(h1(vec3(i+k+1.,r,9.))-.5)*.9;
    float ro=(fb(vec3(p.yz*1.7,i+k+r*7.),4)-.47)*.55,ro2=(fb(vec3(p.yz*1.7,i+k+1.+r*7.),4)-.47)*.55;
    float gap=.035+.09*h1(vec3(i+k,r,1.)),gap2=.035+.09*h1(vec3(i+k+1.,r,1.));
    float s=max(a+gap+tilt*p.y+ro-p.x,p.x-(b-gap2+tilt2*p.y+ro2))*.72;
    float d=max(c,s);float e=.05;vec2 u=max(vec2(c+e,s+e),0.);d=max(d,min(max(c+e,s+e),0.)+length(u)-e);
    if(d<best){best=d;pc=i+k;}}
  return best;}
vec2 map(vec3 p){ // y up; cores lie along x, rows along z
  float d=p.y+1.02,m=0.;
  int n=ROWS();float r=n==1?0.:clamp(floor(p.z/PITCH+.5),-3.,3.);
  float pc;float c=cyl(p-vec3(0,0,r*PITCH),r+4.,pc);if(c<d){d=c;m=1.;}
  if(n>1){for(float k=-.5;k<=.5;k++){float w=(floor(p.z/PITCH+.5)+k)*PITCH;vec2 q=abs(vec2(p.z-w,p.y+.75))-vec2(.035,.5);float b=length(max(q,0.))+min(max(q.x,q.y),0.)-.01;if(b<d){d=b;m=2.;}}}
  return vec2(d,m);}
vec3 nrm(vec3 p){vec2 e=vec2(.0016,0);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
float march(vec3 ro,vec3 rd,float mx,out float m){float t=.004;m=-1.;for(int i=0;i<150;i++){vec2 h=map(ro+rd*t);if(h.x<.0007*(1.+t*.15)){m=h.y;return t;}t+=h.x*.8;if(t>mx)break;}return 1e9;}
// stone colour. kind 0 gneiss 1 granite 2 limestone 3 shale 4 sandstone
vec3 stone(vec3 p,float kind,out float ro){ro=.62;vec3 c;
  if(kind<.5){vec3 w=p+1.1*vec3(fb(p*.42,4),fb(p*.42+9.,4),fb(p*.42+21.,4));float s=dot(w,normalize(vec3(.86,.42,.3)));
    float b=fb(vec3(s*3.1,0,0)+p*.05,5);float fine=fb(vec3(s*15.,p.y*.8,p.z*.8),4);float k=smoothstep(.36,.62,b*.72+fine*.34);
    vec3 v=vor(vec3(s*34.,p.y*19.,p.z*19.)+.6*ns(p*12.)),gr=vor(p*46.);vec3 light=mix(vec3(.69,.635,.57),vec3(.79,.755,.70),v.z);light*=.93+.14*gr.z;light=mix(light,vec3(.62,.44,.36),smoothstep(.55,.75,fb(vec3(s*1.7+4.,0,0),3))*.75);
    vec3 dark=mix(vec3(.05,.05,.054),vec3(.115,.11,.106),v.z*.6+gr.z*.4);if(gr.z>.88)dark=mix(dark,vec3(.30,.285,.265),.75);c=mix(dark,light,clamp(k+(v.z-.5)*.3,0.,1.));c*=.86+.28*fine;ro=mix(.38,.6,k);
    float q=abs(s-2.35-.25*ns(p*1.1));c=mix(c,vec3(.86,.84,.80),smoothstep(.1,.05,q));}
  else if(kind<1.5){vec3 v=vor(p*7.+.35*ns(p*9.)),u=vor(p*15.+3.);c=v.z<.36?vec3(.70,.49,.40):v.z<.68?vec3(.76,.72,.66):vec3(.52,.51,.50);c*=.84+.3*u.z;if(u.z>.74)c=vec3(.06,.06,.065);c*=mix(.72,1.,smoothstep(0.,.1,v.y));ro=.5;}
  else if(kind<2.5){float s=dot(p,normalize(vec3(.97,.2,.1)))+.3*fb(p*.8,3);float b=fb(vec3(s*2.6,0,0),5);c=mix(vec3(.60,.56,.49),vec3(.80,.77,.70),smoothstep(.3,.7,b));c*=.9+.2*fb(p*9.,4);vec3 v=vor(p*3.1);c=mix(c,vec3(.88,.86,.81),step(.8,v.z)*smoothstep(.3,.22,v.x)*.7);float st=abs(fb(vec3(s*.9,p.yz*1.4),4)-.5);c=mix(c,vec3(.25,.22,.2),smoothstep(.012,.0,st)*.7);ro=.72;}
  else if(kind<3.5){float s=dot(p,normalize(vec3(.95,-.28,.1)))+.12*fb(p*1.3,3);float b=fb(vec3(s*9.,p.y*.3,0),5);c=mix(vec3(.085,.09,.095),vec3(.25,.25,.245),smoothstep(.3,.72,b));c=mix(c,vec3(.48,.46,.43),smoothstep(.69,.74,fb(vec3(s*4.,1.,0),3)));ro=.56;}
  else{float s=dot(p,normalize(vec3(.9,.38,.1)))+.35*fb(p*.6,3);float b=fb(vec3(s*5.,0,0),5);c=mix(vec3(.50,.31,.19),vec3(.76,.60,.42),smoothstep(.28,.7,b));c*=.82+.36*vor(p*24.).z;ro=.8;}
  return c;}
float kindOf(float r){return SCENE==1?(r<-2.5?2.:r<-1.5?0.:r<-.5?3.:r<.5?1.:r<1.5?4.:r<2.5?0.:2.):SCENE>=10?float(SCENE-10):0.;}
vec3 env(vec3 d){float t=.5+.5*d.y;return mix(vec3(.30,.31,.33),vec3(.62,.65,.70),t)*.55;}
// what wet stone mirrors: a dim room and one long strip light
vec3 mir(vec3 d){float a=atan(d.z,d.y);float k=smoothstep(.17,.05,abs(a-.42))+.35*smoothstep(.10,.02,abs(a+.35));return env(d)*.22+vec3(1.,.97,.93)*k*3.4*smoothstep(-.1,.4,d.y);}
vec3 L0,LU,LV;
vec3 shade(vec3 ro,vec3 rd,bool spec){ // path: two bounces, one soft box
  vec3 acc=vec3(0),th=vec3(1);
  for(int b=0;b<3;b++){float m;float t=march(ro,rd,60.,m);if(m<-.5){acc+=th*(b==0?BG*.78:env(rd));break;}
    vec3 p=ro+rd*t,n=nrm(p);vec3 al;float rg=.9;float r=ROWS()==1?0.:clamp(floor(p.z/PITCH+.5),-3.,3.);bool st=m>.5&&m<1.5;
    if(st){vec3 q=p-vec3(0,0,r*PITCH);al=stone(q+vec3(r*31.7,r*5.1,0),kindOf(r),rg);al=pow(al,vec3(1.25));al=mix(al,vec3(.40,.385,.36)*(.75+.5*fb(q*5.,4)),DUST);if(WET>.5){al=mix(vec3(dot(al,vec3(.3,.6,.1))),pow(al,vec3(1.3)),ORTHO>0.?1.2:1.35);al=max(al,vec3(.004));rg=.2;}
      float bm=fb(q*22.,3);vec3 e=vec3(.01,0,0);if(WET<.5)n=normalize(n+1.8*vec3(fb((q+e.xyy)*22.,3)-bm,fb((q+e.yxy)*22.,3)-bm,fb((q+e.yyx)*22.,3)-bm));else{float b2=ns(q*5.);n=normalize(n+.75*vec3(ns((q+e.xyy)*5.)-b2,ns((q+e.yxy)*5.)-b2,ns((q+e.yyx)*5.)-b2));}}
    else if(m>1.5){al=vec3(.07,.062,.055);rg=.7;}
    else al=BG*.92;
    vec3 lp=L0+LU*(rnd()-.5)+LV*(rnd()-.5),l=lp-p;float ld=length(l);l/=ld;float nl=max(dot(n,l),0.);if(m<.5){ld=19.5;nl=.8;}
    if(nl>0.){float q;float s=march(p+n*.006,l,ld,q);if(q<-.5){vec3 h=normalize(l-rd);float a=rg*rg,nh=max(dot(n,h),0.),vh=max(dot(-rd,h),0.),nv=max(dot(n,-rd),.05);float D=a*a/(3.1416*pow(nh*nh*(a*a-1.)+1.,2.));float k=(rg+1.)*(rg+1.)/8.;float G=nl/(nl*(1.-k)+k)*nv/(nv*(1.-k)+k);float Fr=.04+.96*pow(1.-vh,5.);float sp=m>.5?min(D*G*Fr/(4.*nl*nv),6.):0.;
      acc+=th*(al/3.1416+sp)*nl*vec3(1.,.965,.91)*(900./(ld*ld));}}
    if(b==0&&m<.5){float far=smoothstep(11.,30.,t);if(rnd()<far){acc=BG*.78;break;}}
    if(st&&WET>.5){vec3 rf=reflect(rd,n);float Fr=.04+.96*pow(1.-max(dot(-rd,n),0.),5.);acc+=th*Fr*mir(rf);}
    float u=rnd(),v=rnd()*6.2832;vec3 up=abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0),tx=normalize(cross(up,n)),ty=cross(n,tx);rd=normalize(tx*cos(v)*sqrt(u)+ty*sin(v)*sqrt(u)+n*sqrt(1.-u));ro=p+n*.006;th*=al;
    if(max(th.x,max(th.y,th.z))<.02)break;}
  return acc;}
void main(){vec2 px=gl_FragCoord.xy+OFF;sd=uint(px.x)*1973u+uint(px.y)*9277u+uint(F)*26699u+1u;rnd();rnd();
  L0=vec3(-9.,15.,-9.);vec3 ln=normalize(-L0);LU=normalize(cross(ln,vec3(0,1,0)))*9.;LV=normalize(cross(LU,ln))*5.;
  vec2 uv=(px+vec2(rnd(),rnd())-.5*R)/R.y;float c=cos(ROLL),s=sin(ROLL);uv=mat2(c,-s,s,c)*uv;
  vec3 f=normalize(CT-CP),r=normalize(cross(f,abs(f.y)>.98?vec3(0,0,-1):vec3(0,1,0))),u=cross(r,f);vec3 ro=CP,rd;
  if(ORTHO>0.){ro=CP+(r*uv.x+u*uv.y)*ORTHO;rd=f;}else{rd=normalize(f*FOV+r*uv.x+u*uv.y);vec3 fp=ro+rd*FOCUS/dot(rd,f);float a=rnd()*6.2832,q=sqrt(rnd())*APER;ro+=r*cos(a)*q+u*sin(a)*q;rd=normalize(fp-ro);}
  if(MASK>.5){float m;march(ro,rd,60.,m);o=vec4(vec3(m>.5?1.:0.),1);return;}
  vec3 col=min(shade(ro,rd,true),vec3(8.));o=vec4(col*EXP,1);}
