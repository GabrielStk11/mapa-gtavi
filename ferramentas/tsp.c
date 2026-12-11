// rota aberta mais curta (heurística): vizinho mais próximo + 2-opt + or-opt, várias partidas
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
static int n; static double *X,*Y;
static double D(int a,int b){double dx=X[a]-X[b],dy=Y[a]-Y[b];return sqrt(dx*dx+dy*dy);}
static double E(int*p,int i,int j){ if(i<0||j>=n) return 0; return D(p[i],p[j]); } // aresta entre posições i e j (inexistente = 0)
static double len(int*p){double s=0;for(int i=0;i+1<n;i++)s+=D(p[i],p[i+1]);return s;}
static void rev(int*p,int i,int j){while(i<j){int t=p[i];p[i]=p[j];p[j]=t;i++;j--;}}
static int twoopt(int*p){
  int melhorou=0,mud=1;
  while(mud){mud=0;
    for(int i=0;i<n-1;i++) for(int j=i+1;j<n;j++){
      double antes=E(p,i-1,i)+E(p,j,j+1);
      double depois=(i>0?D(p[i-1],p[j]):0)+(j<n-1?D(p[i],p[j+1]):0);
      if(depois<antes-1e-12){rev(p,i,j);mud=1;melhorou=1;}
    }}
  return melhorou;
}
static int oropt(int*p,int*tmp){
  int melhorou=0;
  for(int L=1;L<=3;L++) for(int i=0;i+L<=n;i++){
    int j=i+L-1; // segmento p[i..j]
    double rem=E(p,i-1,i)+E(p,j,j+1)-((i>0&&j<n-1)?D(p[i-1],p[j+1]):0);
    // tenta inserir entre k e k+1 (k fora do segmento), também nas pontas
    double best=0;int bk=-2,brev=0;
    for(int k=-1;k<n;k++){ if(k>=i-1&&k<=j) continue;
      int a=k, b=k+1; if(b>=i&&b<=j) continue;
      double base=(a>=0&&b<n)?D(p[a],p[b]):0;
      for(int r=0;r<2;r++){int s=r?p[j]:p[i], e=r?p[i]:p[j];
        double add=(a>=0?D(p[a],s):0)+(b<n?D(e,p[b]):0)-base;
        double g=rem-add; if(g>best+1e-12){best=g;bk=k;brev=r;}}
    }
    if(bk!=-2){ int m=0; int seg[3]; for(int t=0;t<L;t++)seg[t]=p[i+t]; if(brev){for(int t=0;t<L/2;t++){int q=seg[t];seg[t]=seg[L-1-t];seg[L-1-t]=q;}}
      for(int k=-1;k<n;k++){ if(k>=0 && !(k>=i&&k<=j)) tmp[m++]=p[k]; if(k==bk) for(int t=0;t<L;t++) tmp[m++]=seg[t]; }
      memcpy(p,tmp,sizeof(int)*n); melhorou=1; }
  }
  return melhorou;
}
int main(int argc,char**argv){
  int R=argc>1?atoi(argv[1]):10; if(scanf("%d",&n)!=1) return 1;
  X=malloc(8*n);Y=malloc(8*n); for(int i=0;i<n;i++) scanf("%lf %lf",&X[i],&Y[i]);
  int*p=malloc(4*n),*best=malloc(4*n),*tmp=malloc(4*n),*usado=malloc(4*n); double bl=1e18;
  srand(7);
  for(int r=0;r<R && n>0;r++){
    int s=(r==0)?0:rand()%n; memset(usado,0,4*n); p[0]=s; usado[s]=1;
    for(int i=1;i<n;i++){int c=-1;double cd=1e18;for(int k=0;k<n;k++) if(!usado[k]){double d=D(p[i-1],k);if(d<cd){cd=d;c=k;}} p[i]=c;usado[c]=1;}
    if(n>3) { int g=0; do{ twoopt(p); g++; }while(oropt(p,tmp) && g<50); }
    double l=len(p); if(l<bl){bl=l;memcpy(best,p,4*n);}
  }
  for(int i=0;i<n;i++) printf("%d ",best[i]); printf("\n%.6f\n",bl); return 0;
}
