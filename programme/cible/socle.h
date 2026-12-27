/* SiAlors, cible de calcul C11. Ce fichier est incorporé au source produit.
   Ni interpréteur, ni lecture de l'entrée standard, ni fichier de configuration. */
#include <inttypes.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <limits.h>
#if !defined(__SIZEOF_INT128__) || CHAR_BIT != 8
#error "Cette cible de SiAlors exige les entiers de 128 bits et les octets de huit bits."
#endif

typedef __int128 large;
typedef struct valeur V;
struct valeur {
    int64_t n;
    size_t longueur;
    const char *texte;
    V *liste;
};
_Static_assert(sizeof(V) <= 32, "Registre trop grand");
enum { capacite = 64 * 1024 * 1024, lignes = 1024 * 1024, plafond = 10000000 };
static int json;
static unsigned operations, budget = plafond, memoire, occupation, auxiliaire;
static size_t utilise;
static char sortie[lignes];
static const char *fichier, *fonction;
static unsigned ligne;

/* N'afficher la sortie qu'en cas de succès. Les fragments de programme ne
   servent jamais de formats. Toutes les chaînes ont une longueur en octets. */
static void fragment(const char *s, size_t n) {
    for (size_t j=0; j<n; ++j) {
        unsigned char c = (unsigned char)s[j];
        if (c == '\\' || c == '"') { putchar('\\'); putchar(c); }
        else if (c == '\n') fputs("\\n", stdout);
        else if (c == '\t') fputs("\\t", stdout);
        else if (c == '\r') fputs("\\r", stdout);
        else if (c == '\b') fputs("\\b", stdout);
        else if (c == '\f') fputs("\\f", stdout);
        else if (c < 32 || c == '<' || c == '>' || c == '&') printf("\\u%04x", (unsigned)c);
        else if (c == 0xe2 && n-j >= 3 && (unsigned char)s[j+1] == 0x80 &&
                 ((unsigned char)s[j+2] == 0xa8 || (unsigned char)s[j+2] == 0xa9)) {
            fputs((unsigned char)s[j+2] == 0xa8 ? "\\u2028" : "\\u2029",stdout);
            j+=2;
        } else putchar(c);
    }
}
static void citer(const char *s, size_t n) {
    putchar('"');
    fragment(s,n);
    putchar('"');
}
static _Noreturn void diagnostic(const char *motif, size_t longueur) {
    if (!json) {
        fprintf(stderr, "SiAlors · %s, ligne %u, colonne 1 : %s · ", fichier, ligne, fonction);
        fwrite(motif,1,longueur,stderr);
        fputc('\n',stderr);
    } else {
        fputs("{\"colonne\":1,\"erreur\":\"",stdout);
        fragment(fichier,strlen(fichier));
        printf(", ligne %u, colonne 1 : ",ligne);
        fragment(fonction,strlen(fonction));
        fputs(" · ",stdout);
        fragment(motif,longueur);
        fputs("\",\"fichier\":",stdout);
        citer(fichier, strlen(fichier));
        printf(",\"ligne\":%u}\n",ligne);
    }
    exit(2);
}
static _Noreturn void echec(const char *motif) {
    diagnostic(motif,strlen(motif));
}
static void facturer(size_t n) {
    if (n > budget-operations) echec("budget d’opérations épuisé");
    operations += (unsigned)n;
}
static void reserver(size_t n) {
    if (n > capacite-memoire) echec("budget mémoire dépassé");
    memoire += (unsigned)n;
}
static void entrer(unsigned base, unsigned taille, unsigned profondeur) {
    if (profondeur >= 64) echec("profondeur maximale de 64 appels atteinte");
    if (base+taille > occupation) {
        reserver((base+taille-occupation)*32U);
        occupation = base+taille;
    }
}
static void espace_entiers(unsigned taille) {
    if (taille > auxiliaire) {
        reserver((taille-auxiliaire)*8U);
        auxiliaire = taille;
    }
}

static V nombre(int64_t n) { return (V){.n=n}; }
static V chaine(const char *s, size_t n) { return (V){.texte=s,.longueur=n}; }
static const char *depassement = "dépassement de capacité sur 64 bits";
static const char *precision = "résultat inexact pour ce type, aucun arrondi effectué";
static const char *inexact = "division inexacte entre entiers. Utilisez quotient(a, b) pour la partie entière ou a % b pour le reste.";
static V borne(large n) {
    if (n < INT64_MIN || n > INT64_MAX) echec(depassement);
    return nombre((int64_t)n);
}
static V opposer(int64_t n) {
    if (n == INT64_MIN) echec("dépassement de capacité");
    return nombre(-n);
}
static V diviser(large a, int64_t b, const char *si_reste) {
    if (!b) echec("division par zéro");
    /* a est produit par au plus deux entiers signés de 64 bits.
       Le quotient et le reste sont toujours définis dans le type large. */
    large q=a/b;
    if (q <= -((large)1<<64) || q >= (large)1<<64) echec(depassement);
    if (si_reste && a%b) echec(si_reste);
    if (!si_reste && q > INT64_MAX) echec("dépassement de capacité");
    return borne(q);
}
static V reste(int64_t a, int64_t b) {
    if (!b) echec("division par zéro");
    return nombre(b == -1 ? 0 : a%b);
}

/* Une seule allocation physique, des réservations logiques identiques à SIA2.
   L'alignement et la place du vecteur tiennent dans 96 + 40*n octets. */
static unsigned char *zone;
static size_t position;
static void *allouer(size_t n, size_t alignement) {
    if (!zone) {
        zone=malloc(capacite);
        if (!zone) echec("mémoire indisponible");
    }
    position=(position+alignement-1)/alignement*alignement;
    if (position>capacite || n>capacite-position) echec("budget mémoire dépassé");
    position+=n;
    return zone+(position-n);
}
static V joindre(V a, V b) {
    size_t n=a.longueur+b.longueur;
    reserver(n);
    if (!n) return chaine("",0);
    char *s=allouer(n,1);
    if (a.longueur) memcpy(s,a.texte,a.longueur);
    if (b.longueur) memcpy(s+a.longueur,b.texte,b.longueur);
    return chaine(s,n);
}
static int comparer(V a, V b) {
    size_t n=a.longueur<b.longueur ? a.longueur : b.longueur;
    facturer(n/16);
    int c=n ? memcmp(a.texte,b.texte,n) : 0;
    return c ? c : (a.longueur>b.longueur)-(a.longueur<b.longueur);
}
static V caracteres(V a) {
    facturer(a.longueur/16);
    int64_t n=0;
    for (size_t i=0;i<a.longueur;i++) n+=((unsigned char)a.texte[i]&192)!=128;
    return nombre(n);
}
static V liste(size_t n) {
    if (n>100000) echec("collection limitée à 100 000 éléments");
    reserver(96+40*n);
    return (V){.longueur=n,.liste=n ? allouer(n*sizeof(V),_Alignof(V)) : NULL};
}
static V intervalle(int64_t lo, int64_t hi, int compact) {
    large n=(large)hi-lo;
    if (n<0 || n>100000) echec("intervalle de 0 à 100 000 éléments attendu");
    if (compact) {
        facturer((size_t)n);
        reserver(96);
    } else {
        reserver(96+40*(size_t)n);
        facturer((size_t)n);
    }
    return (V){.n=lo,.longueur=(size_t)n};
}
static V element(V a, int64_t j) {
    if (j<0 || (uint64_t)j>=a.longueur) echec("indice hors limites, la première position est 0");
    return a.liste ? a.liste[j] : nombre(a.n+j);
}

enum genre { Entier, Booleen, Decimal, Texte };
static V formater(V a, enum genre t, char *tampon) {
    if (t==Texte) return a;
    if (t==Booleen) return chaine(a.n ? "vrai" : "faux",4);
    int n;
    if (t==Decimal) {
        uint64_t q=a.n<0 ? (uint64_t)(-(large)a.n) : (uint64_t)a.n;
        n=snprintf(tampon,32,"%s%" PRIu64 ".%06" PRIu64,a.n<0 ? "-" : "",q/1000000,q%1000000);
    } else n=snprintf(tampon,32,"%" PRId64,a.n);
    if (n<0 || n>=32) echec("format numérique invalide");
    return chaine(tampon,(size_t)n);
}
static V convertir(V a, enum genre t) {
    char tampon[32];
    return joindre(formater(a,t,tampon),chaine("",0));
}
static void afficher(V a, enum genre t) {
    char tampon[32];
    V s=formater(a,t,tampon);
    if (s.longueur>=lignes-utilise) echec("sortie supérieure à 1 Mio");
    if (s.longueur) memcpy(sortie+utilise,s.texte,s.longueur);
    utilise+=s.longueur;
    sortie[utilise++]='\n';
}
static int parametres(int argc, char **argv) {
    int fixe=0;
    for (int i=1;i<argc;i++) {
        if (!json && !strcmp(argv[i],"--json")) { json=1; continue; }
        if (fixe || strcmp(argv[i],"--budget") || ++i>=argc) return 0;
        fixe=1;
        unsigned n=0;
        for (const char *s=argv[i]; *s; ++s) {
            if (*s<'0' || *s>'9') return 0;
            n=n*10+(unsigned)(*s-'0');
            if (n>plafond) return 0;
        }
        if (!n) return 0;
        budget=n;
    }
    return 1;
}
static int terminer(void) {
    if (json) {
        fputs("{\"sortie\":",stdout);
        citer(sortie,utilise);
        printf(",\"operations\":%u,\"memoireLogique\":%u}\n",operations,memoire);
    } else if (fwrite(sortie,1,utilise,stdout)!=utilise) return 2;
    return fflush(stdout)==0 && !ferror(stdout) ? 0 : 2;
}

