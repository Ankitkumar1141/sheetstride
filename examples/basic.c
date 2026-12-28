#include "sheetstride.h"
#include <assert.h>
#include <stdlib.h>
#include <string.h>
int main(void) {
    const char *text="Item\tCount\nTea\t12";

    const uint8_t *data=(const uint8_t *) text;
    uint8_t tiny[1]={99};
    int32_t size=ss_write(data,strlen(text),tiny,0);
    assert(size>100);
    assert(ss_write(data,strlen(text),tiny,1)==-2 && tiny[0]==99);
    uint8_t *file=malloc(size);
    assert(file && ss_write(data,strlen(text),file,size)==size);
    const uint8_t types[]={1,2};
    assert(ss_typed(data,strlen(text),types,2,tiny,0)>100);
    free(file);
    return 0;
}
