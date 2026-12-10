pipeline {
    agent any

    environment {
        AWS_REGION = 'us-east-1'
        ECR_REPOSITORY = 'task-manager'
        EKS_CLUSTER = 'task-manager-cluster'
        K8S_NAMESPACE = 'task-manager'
        S3_BUCKET = 'YOUR_S3_BUCKET'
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

        stage('Push to ECR') {
            steps {
                sh '''
                ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
                ECR_URI=$ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$ECR_REPOSITORY
                echo "ECR Repository: $ECR_URI"

                aws ecr get-login-password --region $AWS_REGION |
                docker login --username AWS --password-stdin $ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com

                docker tag task-manager:$BUILD_NUMBER $ECR_URI:$BUILD_NUMBER
                docker push $ECR_URI:$BUILD_NUMBER
                '''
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
                  s3://$S3_BUCKET/task-manager/
                '''
            }
        }

        stage('Deploy to EKS') {
            steps {
                sh '''
                ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
                ECR_URI=$ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$ECR_REPOSITORY

                aws eks update-kubeconfig \
                  --region $AWS_REGION \
                  --name $EKS_CLUSTER

                helm upgrade --install task-manager \
                  ./helm/task-manager \
                  --namespace $K8S_NAMESPACE \
                  --create-namespace \
                  --set image.repository=$ECR_URI \
                  --set image.tag=$BUILD_NUMBER
                '''
            }
        }

        stage('Validation') {
            steps {
                sh 'kubectl get pods -n $K8S_NAMESPACE'
                sh 'kubectl get services -n $K8S_NAMESPACE'
            }
        }
    }

    post {
        always {
            cleanWs()
        }
    }
}