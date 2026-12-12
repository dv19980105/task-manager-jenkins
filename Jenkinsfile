
pipeline {
    agent any

    environment {
        AWS_REGION = 'ap-southeast-2'
        GHCR_USERNAME = 'dv19980105'
        GHCR_IMAGE = 'ghcr.io/dv19980105/task-manager'
        EKS_CLUSTER = 'task-manager-cluster'
        K8S_NAMESPACE = 'task-manager'
        S3_BUCKET = 'task-manager-helm-charts-035750120788'
    }

    stages {

        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Build and Test') {
            steps {
                sh 'npm ci'
                sh 'npm test'
            }
        }

        stage('Docker Build') {
            steps {
                sh 'docker build -t task-manager:$BUILD_NUMBER .'
            }
        }

        stage('Push to GHCR') {
            steps {
                withCredentials([
                    string(
                        credentialsId: 'ghcr-token',
                        variable: 'GHCR_TOKEN'
                    )
                ]) {
                    sh '''
                    echo "$GHCR_TOKEN" | docker login ghcr.io \
                      -u "$GHCR_USERNAME" --password-stdin

                    docker tag task-manager:$BUILD_NUMBER \
                      $GHCR_IMAGE:$BUILD_NUMBER

                    docker push $GHCR_IMAGE:$BUILD_NUMBER

                    docker logout ghcr.io
                    '''
                }
            }
        }

        stage('Helm Package') {
            steps {
                sh '''
                helm lint helm/task-manager

                helm package helm/task-manager \
                  --version 1.0.$BUILD_NUMBER \
                  --app-version $BUILD_NUMBER
                '''
            }
        }

        stage('Publish Helm Chart') {
            steps {
                sh '''
                aws s3 cp task-manager-1.0.$BUILD_NUMBER.tgz \
                  s3://$S3_BUCKET/task-manager/ \
                  --region $AWS_REGION
                '''
            }
        }

        stage('Deploy to EKS') {
            steps {
                withCredentials([
                    string(
                        credentialsId: 'ghcr-token',
                        variable: 'GHCR_TOKEN'
                    )
                ]) {
                    sh '''
                    aws eks update-kubeconfig \
                      --region $AWS_REGION \
                      --name $EKS_CLUSTER

                    kubectl create namespace $K8S_NAMESPACE \
                      --dry-run=client -o yaml | kubectl apply -f -

                    kubectl create secret docker-registry ghcr-secret \
                      --namespace $K8S_NAMESPACE \
                      --docker-server=https://ghcr.io \
                      --docker-username="$GHCR_USERNAME" \
                      --docker-password="$GHCR_TOKEN" \
                      --dry-run=client -o yaml | kubectl apply -f -

                    helm upgrade --install task-manager \
                      ./helm/task-manager \
                      --namespace $K8S_NAMESPACE \
                      --set image.repository=$GHCR_IMAGE \
                      --set image.tag=$BUILD_NUMBER
                    '''
                }
            }
        }

        stage('Validation') {
            steps {
                sh '''
                kubectl get pods -n $K8S_NAMESPACE
                kubectl get services -n $K8S_NAMESPACE
                '''
            }
        }
    }

    post {
        always {
            cleanWs()
        }
    }
}
