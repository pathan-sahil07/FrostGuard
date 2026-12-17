#!/bin/sh
set -eu
export DOCKER_HOST=unix://$HOME/.docker/run/docker.sock SAM_CLI_TELEMETRY=0 AWS_DEFAULT_REGION=ap-south-1 AWS_EC2_METADATA_DISABLED=true
bundle=$(mktemp -d /private/tmp/frostguard.XXXXXX)
cp -R .aws-sam/build/. "$bundle/" && .samcli/bin/sam local invoke Planner -t "$bundle/template.yaml" -e event.json "$@"
