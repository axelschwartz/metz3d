#!/bin/sh
# Calcul bridé : 8 cœurs sur 16, 12 Go, priorité basse (le serveur héberge des sites)
exec docker run --rm --cpus ${CPUS:-8} --memory ${MEM:-12g} --memory-swap ${MEM:-12g} --cpu-shares 128 -e OMP_NUM_THREADS=${CPUS:-8} -v "$(cd "$(dirname "$0")/../.." && pwd)/data/raw/armes:/w" -w /w metz-armes "$@"
